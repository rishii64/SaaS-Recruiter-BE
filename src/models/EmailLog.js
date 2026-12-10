module.exports = (sequelize, DataTypes) => {
  const EmailLog = sequelize.define(
    'EmailLog',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      recipient_email: { type: DataTypes.STRING(255), allowNull: false },
      subject: { type: DataTypes.STRING(255), allowNull: false },
      template_name: { type: DataTypes.STRING(100), allowNull: true },
      status: {
        type: DataTypes.ENUM('queued', 'sent', 'failed'),
        defaultValue: 'queued',
        allowNull: false,
      },
      error_message: { type: DataTypes.TEXT, allowNull: true },
      metadata: { type: DataTypes.JSONB, defaultValue: {} },
      sent_by: { type: DataTypes.UUID, allowNull: true },
      sent_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'email_logs', underscored: true }
  );
  return EmailLog;
};
