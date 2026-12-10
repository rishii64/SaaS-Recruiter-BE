module.exports = (sequelize, DataTypes) => {
  const LeadActivity = sequelize.define(
    'LeadActivity',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      lead_id: { type: DataTypes.UUID, allowNull: false },
      user_id: { type: DataTypes.UUID, allowNull: true },
      activity_type: {
        type: DataTypes.ENUM('call', 'email', 'meeting', 'demo', 'follow_up', 'note'),
        defaultValue: 'note',
        allowNull: false,
      },
      subject: { type: DataTypes.STRING(200), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      outcome: { type: DataTypes.STRING(150), allowNull: true },
      scheduled_at: { type: DataTypes.DATE, allowNull: true },
      completed_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'lead_activities', underscored: true }
  );

  LeadActivity.associate = (db) => {
    LeadActivity.belongsTo(db.SalesLead, { foreignKey: 'lead_id', as: 'lead' });
    LeadActivity.belongsTo(db.User, { foreignKey: 'user_id', as: 'user' });
  };

  return LeadActivity;
};
