module.exports = (sequelize, DataTypes) => {
  const CandidateInvitation = sequelize.define(
    'CandidateInvitation',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      token_hash: { type: DataTypes.STRING(255), unique: true, allowNull: false },
      token_preview: { type: DataTypes.STRING(32), allowNull: true },
      candidate_name: { type: DataTypes.STRING(150), allowNull: false },
      candidate_email: { type: DataTypes.STRING(255), allowNull: false },
      candidate_phone: { type: DataTypes.STRING(30), allowNull: true },
      notes: { type: DataTypes.TEXT, allowNull: true },
      status: {
        type: DataTypes.ENUM('sent', 'pending', 'completed', 'expired', 'revoked'),
        defaultValue: 'sent',
        allowNull: false,
      },
      invited_by: { type: DataTypes.UUID, allowNull: false },
      candidate_id: { type: DataTypes.UUID, allowNull: true },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      sent_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, allowNull: false },
      completed_at: { type: DataTypes.DATE, allowNull: true },
      resend_count: { type: DataTypes.INTEGER, defaultValue: 0, allowNull: false },
    },
    { tableName: 'candidate_invitations', underscored: true }
  );

  CandidateInvitation.associate = (db) => {
    CandidateInvitation.belongsTo(db.User, { foreignKey: 'invited_by', as: 'inviter' });
    CandidateInvitation.hasOne(db.Candidate, { foreignKey: 'invitation_id', as: 'candidate' });
  };

  return CandidateInvitation;
};
