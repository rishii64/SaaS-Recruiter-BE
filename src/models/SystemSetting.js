module.exports = (sequelize, DataTypes) => {
  const SystemSetting = sequelize.define(
    'SystemSetting',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      key: { type: DataTypes.STRING(100), unique: true, allowNull: false },
      value: { type: DataTypes.TEXT, allowNull: true },
      category: { type: DataTypes.STRING(60), defaultValue: 'general', allowNull: false },
      description: { type: DataTypes.STRING(255), allowNull: true },
      is_public: { type: DataTypes.BOOLEAN, defaultValue: false, allowNull: false },
      updated_by: { type: DataTypes.UUID, allowNull: true },
    },
    { tableName: 'system_settings', underscored: true }
  );
  return SystemSetting;
};
