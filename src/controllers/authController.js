const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const config = require('../config');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateSecureToken, hashToken } = require('../utils/token');
const { sendPasswordResetEmail } = require('../services/emailService');
const { logAudit } = require('../services/auditService');
const { User, Role, Permission, PasswordResetToken, Employer } = require('../models');

const signTokens = (user) => {
  const payload = { sub: user.id, email: user.email };
  const accessToken = jwt.sign(payload, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiresIn,
  });
  const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
  });
  return { accessToken, refreshToken };
};

const formatUserResponse = (user) => {
  const roles = (user.roles || []).map((r) => r.name);
  const permissions = new Set();
  (user.roles || []).forEach((r) => {
    (r.permissions || []).forEach((p) => permissions.add(p.code));
  });
  return {
    id: user.id,
    user_id: user.user_id,
    email: user.email,
    full_name: user.full_name,
    phone: user.phone,
    avatar_url: user.avatar_url,
    is_active: user.is_active,
    last_login_at: user.last_login_at,
    roles,
    primaryRole: roles[0] || null,
    permissions: Array.from(permissions),
    employers: user.employers || [],
  };
};

exports.login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  if (!identifier || !password) {
    throw new ApiError(400, 'Login identifier and password are required');
  }

  const user = await User.findOne({
    where: {
      [Op.or]: [{ email: identifier.trim().toLowerCase() }, { user_id: identifier.trim() }],
    },
    include: [
      {
        model: Role,
        as: 'roles',
        through: { attributes: [] },
        include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }],
      },
      {
        model: Employer,
        as: 'employers',
        through: { attributes: ['designation', 'is_primary'] },
      },
    ],
  });

  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }
  if (!user.is_active) {
    throw new ApiError(403, 'Account is deactivated. Please contact Administrator.');
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const { accessToken, refreshToken } = signTokens(user);
  await user.update({
    refresh_token_hash: hashToken(refreshToken),
    last_login_at: new Date(),
  });

  await logAudit({
    userId: user.id,
    action: 'USER_LOGIN',
    entityType: 'user',
    entityId: user.id,
    req,
  });

  res.json({
    success: true,
    data: {
      accessToken,
      refreshToken,
      user: formatUserResponse(user),
    },
  });
});

exports.refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    throw new ApiError(400, 'Refresh token is required');
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, config.jwt.refreshSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findByPk(decoded.sub, {
    include: [
      {
        model: Role,
        as: 'roles',
        through: { attributes: [] },
        include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }],
      },
    ],
  });

  if (!user || !user.is_active || user.refresh_token_hash !== hashToken(refreshToken)) {
    throw new ApiError(401, 'Refresh token revoked or invalid');
  }

  const tokens = signTokens(user);
  await user.update({ refresh_token_hash: hashToken(tokens.refreshToken) });

  res.json({
    success: true,
    data: {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: formatUserResponse(user),
    },
  });
});

exports.logout = asyncHandler(async (req, res) => {
  if (req.user?.id) {
    await User.update({ refresh_token_hash: null }, { where: { id: req.user.id } });
    await logAudit({
      userId: req.user.id,
      action: 'USER_LOGOUT',
      entityType: 'user',
      entityId: req.user.id,
      req,
    });
  }
  res.json({ success: true, message: 'Logged out successfully' });
});

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.user.id, {
    attributes: { exclude: ['password_hash', 'refresh_token_hash'] },
    include: [
      {
        model: Role,
        as: 'roles',
        through: { attributes: [] },
        include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }],
      },
      {
        model: Employer,
        as: 'employers',
        through: { attributes: ['designation', 'is_primary'] },
      },
    ],
  });
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, data: formatUserResponse(user) });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) throw new ApiError(400, 'Email is required');

  const user = await User.findOne({ where: { email: email.trim().toLowerCase() } });
  if (user) {
    const rawToken = generateSecureToken(32);
    const expiresAt = new Date(Date.now() + config.passwordResetExpiryMinutes * 60 * 1000);

    await PasswordResetToken.create({
      user_id: user.id,
      token_hash: hashToken(rawToken),
      expires_at: expiresAt,
    });

    const resetUrl = `${config.frontendUrl}/reset-password/${rawToken}`;
    await sendPasswordResetEmail({ to: user.email, fullName: user.full_name, resetUrl });
  }

  res.json({
    success: true,
    message: 'If an account with that email exists, a password reset link has been sent.',
  });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password || password.length < 8) {
    throw new ApiError(400, 'Valid token and password (min 8 chars) are required');
  }

  const record = await PasswordResetToken.findOne({
    where: {
      token_hash: hashToken(token),
      used_at: null,
      expires_at: { [Op.gt]: new Date() },
    },
  });

  if (!record) {
    throw new ApiError(400, 'Reset token is invalid or has expired');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await User.update(
    { password_hash: passwordHash, refresh_token_hash: null },
    { where: { id: record.user_id } }
  );
  await record.update({ used_at: new Date() });

  await logAudit({
    userId: record.user_id,
    action: 'PASSWORD_RESET',
    entityType: 'user',
    entityId: record.user_id,
    req,
  });

  res.json({ success: true, message: 'Password reset successfully. You may now log in.' });
});
