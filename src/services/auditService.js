const { AuditLog } = require('../models');

const logAudit = async ({ userId = null, action, entityType, entityId = null, details = {}, req = null }) => {
  try {
    await AuditLog.create({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId ? String(entityId) : null,
      details,
      ip_address: req ? req.ip || req.headers['x-forwarded-for'] || null : null,
      user_agent: req ? req.get('user-agent')?.slice(0, 490) || null : null,
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
};

module.exports = { logAudit };
