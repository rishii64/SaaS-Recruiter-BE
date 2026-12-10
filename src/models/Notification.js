module.exports = (sequelize, DataTypes) => {
  const Notification = sequelize.define(
    'Notification',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: { type: DataTypes.UUID, allowNull: false },
      title: { type: DataTypes.STRING(200), allowNull: false },
      message: { type: DataTypes.TEXT, allowNull: false },
      type: {
        type: DataTypes.ENUM('info', 'success', 'warning', 'invitation', 'interview', 'lead', 'system'),
        defaultValue: 'info',
        allowNull: false,
      },
      link: { type: DataTypes.STRING(300), allowNull: true },
      is_read: { type: DataTypes.BOOLEAN, defaultValue: false, allowNull: false },
      metadata: { type: DataTypes.JSONB, defaultValue: {} },
    },
    { tableName: 'notifications', underscored: true }
  );

  Notification.associate = (db) => {
    Notification.belongsTo(db.User, { foreignKey: 'user_id', as: 'user' });
  };

  return Notification;
};
