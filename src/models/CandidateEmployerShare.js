module.exports = (sequelize, DataTypes) => {
  const CandidateEmployerShare = sequelize.define(
    'CandidateEmployerShare',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      candidate_id: { type: DataTypes.UUID, allowNull: false },
      employer_id: { type: DataTypes.UUID, allowNull: false },
      shared_by: { type: DataTypes.UUID, allowNull: true },
      status: {
        type: DataTypes.ENUM('shared', 'viewed', 'shortlisted', 'rejected', 'interviewing', 'hired'),
        defaultValue: 'shared',
        allowNull: false,
      },
      hr_notes: { type: DataTypes.TEXT, allowNull: true },
      employer_notes: { type: DataTypes.TEXT, allowNull: true },
      shared_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, allowNull: false },
    },
    { tableName: 'candidate_employer_shares', underscored: true }
  );

  CandidateEmployerShare.associate = (db) => {
    CandidateEmployerShare.belongsTo(db.Candidate, { foreignKey: 'candidate_id', as: 'candidate' });
    CandidateEmployerShare.belongsTo(db.Employer, { foreignKey: 'employer_id', as: 'employer' });
    CandidateEmployerShare.belongsTo(db.User, { foreignKey: 'shared_by', as: 'sharer' });
  };

  return CandidateEmployerShare;
};
