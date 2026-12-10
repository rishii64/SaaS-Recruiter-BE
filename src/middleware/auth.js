const jwt = require('jsonwebtoken');
const config = require('../config');
const ApiError = require('../utils/apiError');
const { User, Role, Permission } = require('../models');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication token required');
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwt.accessSecret);

    const user = await User.findByPk(decoded.sub, {
      attributes: { exclude: ['password_hash', 'refresh_token_hash'] },
      include: [
        {
          model: Role,
          as: 'roles',
          through: { attributes: [] },
          include: [
            {
              model: Permission,
              as: 'permissions',
              through: { attributes: [] },
            },
          ],
        },
      ],
    });

    if (!user || !user.is_active) {
      throw new ApiError(401, 'User account is inactive or no longer exists');
    }

    const roleNames = (user.roles || []).map((r) => r.name);
    const permissionCodes = new Set();
    (user.roles || []).forEach((r) => {
      (r.permissions || []).forEach((p) => permissionCodes.add(p.code));
    });

    req.user = {
      id: user.id,
      email: user.email,
      user_id: user.user_id,
      full_name: user.full_name,
      roles: roleNames,
      permissions: Array.from(permissionCodes),
      primaryRole: roleNames[0] || null,
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Access token expired'));
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new ApiError(401, 'Invalid access token'));
    }
    next(err);
  }
};

const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Unauthorized'));
  }
  const hasRole = req.user.roles.some((r) => allowedRoles.includes(r));
  if (!hasRole) {
    return next(new ApiError(403, 'Forbidden: insufficient role privileges'));
  }
  next();
};

const authorizePermissions = (...requiredPerms) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Unauthorized'));
  }
  if (req.user.roles.includes('admin')) {
    return next();
  }
  const hasAll = requiredPerms.every((p) => req.user.permissions.includes(p));
  if (!hasAll) {
    return next(new ApiError(403, 'Forbidden: missing required permission'));
  }
  next();
};

module.exports = {
  authenticate,
  authorizeRoles,
  authorizePermissions,
};
