module.exports = (sequelize, DataTypes) => {
  const CandidateExperience = sequelize.define(
    'CandidateExperience',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      candidate_id: { type: DataTypes.UUID, allowNull: false },
      company_name: { type: DataTypes.STRING(200), allowNull: false },
      job_title: { type: DataTypes.STRING(150), allowNull: false },
      location: { type: DataTypes.STRING(150), allowNull: true },
      start_date: { type: DataTypes.DATEONLY, allowNull: true },
      end_date: { type: DataTypes.DATEONLY, allowNull: true },
      is_current: { type: DataTypes.BOOLEAN, defaultValue: false, allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'candidate_experience', underscored: true }
  );

  CandidateExperience.associate = (db) => {
    CandidateExperience.belongsTo(db.Candidate, { foreignKey: 'candidate_id', as: 'candidate' });
  };

  return CandidateExperience;
};
