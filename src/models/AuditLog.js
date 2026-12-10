module.exports = (sequelize, DataTypes) => {
  const AuditLog = sequelize.define(
    'AuditLog',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: { type: DataTypes.UUID, allowNull: true },
      action: { type: DataTypes.STRING(100), allowNull: false },
      entity_type: { type: DataTypes.STRING(80), allowNull: false },
      entity_id: { type: DataTypes.STRING(100), allowNull: true },
      details: { type: DataTypes.JSONB, defaultValue: {} },
      ip_address: { type: DataTypes.STRING(64), allowNull: true },
      user_agent: { type: DataTypes.STRING(500), allowNull: true },
    },
    { tableName: 'audit_logs', underscored: true }
  );

  AuditLog.associate = (db) => {
    AuditLog.belongsTo(db.User, { foreignKey: 'user_id', as: 'user' });
  };

  return AuditLog;
};
