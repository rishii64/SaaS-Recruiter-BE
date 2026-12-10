const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { logAudit } = require('../services/auditService');
const { invalidateSettingsCache } = require('../services/settingsService');
const {
  User,
  Role,
  Permission,
  UserRole,
  RolePermission,
  AuditLog,
  SystemSetting,
  Employer,
  EmployerUser,
  sequelize,
} = require('../models');

exports.listUsers = asyncHandler(async (req, res) => {
  const { search, role, status } = req.query;
  const where = {};

  if (search) {
    where[Op.or] = [
      { full_name: { [Op.iLike]: `%${search}%` } },
      { email: { [Op.iLike]: `%${search}%` } },
      { user_id: { [Op.iLike]: `%${search}%` } },
    ];
  }
  if (status === 'active') where.is_active = true;
  if (status === 'inactive') where.is_active = false;

  const users = await User.findAll({
    where,
    attributes: { exclude: ['password_hash', 'refresh_token_hash'] },
    include: [
      {
        model: Role,
        as: 'roles',
        through: { attributes: [] },
        ...(role ? { where: { name: role } } : {}),
      },
      {
        model: Employer,
        as: 'employers',
        through: { attributes: ['designation'] },
      },
    ],
    order: [['created_at', 'DESC']],
  });

  res.json({ success: true, data: users });
});

exports.createUser = asyncHandler(async (req, res) => {
  const { full_name, email, user_id, phone, password, role_name, employer_id, designation } = req.body;
  if (!full_name || !email || !password || !role_name) {
    throw new ApiError(400, 'full_name, email, password, and role_name are required');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ where: { email: normalizedEmail } });
  if (existing) throw new ApiError(409, 'Email is already registered');

  if (user_id) {
    const existingUid = await User.findOne({ where: { user_id: user_id.trim() } });
    if (existingUid) throw new ApiError(409, 'User ID is already in use');
  }

  const role = await Role.findOne({ where: { name: role_name } });
  if (!role) throw new ApiError(404, 'Role not found');

  const passwordHash = await bcrypt.hash(password, 10);

  const created = await sequelize.transaction(async (t) => {
    const user = await User.create(
      {
        full_name,
        email: normalizedEmail,
        user_id: user_id || `USR-${Date.now().toString().slice(-6)}`,
        phone,
        password_hash: passwordHash,
        is_active: true,
      },
      { transaction: t }
    );

    await UserRole.create(
      { user_id: user.id, role_id: role.id, assigned_by: req.user.id },
      { transaction: t }
    );

    if (role_name === 'employer' && employer_id) {
      await EmployerUser.create(
        { employer_id, user_id: user.id, designation: designation || 'Hiring Manager', is_primary: false },
        { transaction: t }
      );
    }

    return user;
  });

  await logAudit({
    userId: req.user.id,
    action: 'USER_CREATED',
    entityType: 'user',
    entityId: created.id,
    details: { email: normalizedEmail, role: role_name },
    req,
  });

  const fullUser = await User.findByPk(created.id, {
    attributes: { exclude: ['password_hash', 'refresh_token_hash'] },
    include: [{ model: Role, as: 'roles', through: { attributes: [] } }],
  });

  res.status(201).json({ success: true, data: fullUser });
});

exports.updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { full_name, phone, user_id, is_active, role_name, password } = req.body;

  const user = await User.findByPk(id);
  if (!user) throw new ApiError(404, 'User not found');

  const updates = {};
  if (full_name !== undefined) updates.full_name = full_name;
  if (phone !== undefined) updates.phone = phone;
  if (user_id !== undefined) updates.user_id = user_id;
  if (is_active !== undefined) updates.is_active = Boolean(is_active);
  if (password && password.length >= 8) {
    updates.password_hash = await bcrypt.hash(password, 10);
  }

  await sequelize.transaction(async (t) => {
    await user.update(updates, { transaction: t });
    if (role_name) {
      const role = await Role.findOne({ where: { name: role_name }, transaction: t });
      if (!role) throw new ApiError(404, 'Role not found');
      await UserRole.destroy({ where: { user_id: user.id }, transaction: t });
      await UserRole.create(
        { user_id: user.id, role_id: role.id, assigned_by: req.user.id },
        { transaction: t }
      );
    }
  });

  await logAudit({
    userId: req.user.id,
    action: 'USER_UPDATED',
    entityType: 'user',
    entityId: user.id,
    details: { updates: Object.keys(updates), role_name },
    req,
  });

  const updated = await User.findByPk(id, {
    attributes: { exclude: ['password_hash', 'refresh_token_hash'] },
    include: [{ model: Role, as: 'roles', through: { attributes: [] } }],
  });

  res.json({ success: true, data: updated });
});

exports.listRoles = asyncHandler(async (req, res) => {
  const roles = await Role.findAll({
    include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }],
    order: [['name', 'ASC']],
  });
  const permissions = await Permission.findAll({ order: [['module', 'ASC'], ['code', 'ASC']] });
  res.json({ success: true, data: { roles, permissions } });
});

exports.updateRolePermissions = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { permissionIds } = req.body;
  if (!Array.isArray(permissionIds)) {
    throw new ApiError(400, 'permissionIds array is required');
  }

  const role = await Role.findByPk(id);
  if (!role) throw new ApiError(404, 'Role not found');

  await sequelize.transaction(async (t) => {
    await RolePermission.destroy({ where: { role_id: role.id }, transaction: t });
    if (permissionIds.length > 0) {
      await RolePermission.bulkCreate(
        permissionIds.map((pid) => ({ role_id: role.id, permission_id: pid })),
        { transaction: t }
      );
    }
  });

  await logAudit({
    userId: req.user.id,
    action: 'ROLE_PERMISSIONS_UPDATED',
    entityType: 'role',
    entityId: role.id,
    details: { permissionCount: permissionIds.length },
    req,
  });

  const updated = await Role.findByPk(id, {
    include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }],
  });
  res.json({ success: true, data: updated });
});

exports.listAuditLogs = asyncHandler(async (req, res) => {
  const { action, entity_type, limit = 100 } = req.query;
  const where = {};
  if (action) where.action = { [Op.iLike]: `%${action}%` };
  if (entity_type) where.entity_type = entity_type;

  const logs = await AuditLog.findAll({
    where,
    include: [{ model: User, as: 'user', attributes: ['id', 'full_name', 'email', 'user_id'] }],
    order: [['created_at', 'DESC']],
    limit: Math.min(Number(limit) || 100, 500),
  });

  res.json({ success: true, data: logs });
});

exports.getSettings = asyncHandler(async (req, res) => {
  const settings = await SystemSetting.findAll({ order: [['category', 'ASC'], ['key', 'ASC']] });
  res.json({ success: true, data: settings });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const { settings } = req.body;
  if (!Array.isArray(settings)) {
    throw new ApiError(400, 'settings array is required');
  }

  for (const item of settings) {
    if (!item.key) continue;
    await SystemSetting.upsert({
      key: item.key,
      value: String(item.value ?? ''),
      category: item.category || 'general',
      description: item.description || null,
      updated_by: req.user.id,
    });
  }

  invalidateSettingsCache();

  await logAudit({
    userId: req.user.id,
    action: 'SYSTEM_SETTINGS_UPDATED',
    entityType: 'system_setting',
    details: { keys: settings.map((s) => s.key) },
    req,
  });

  const all = await SystemSetting.findAll({ order: [['category', 'ASC'], ['key', 'ASC']] });
  res.json({ success: true, data: all });
});
