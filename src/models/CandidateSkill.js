module.exports = (sequelize, DataTypes) => {
  const CandidateSkill = sequelize.define(
    'CandidateSkill',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      candidate_id: { type: DataTypes.UUID, allowNull: false },
      skill_name: { type: DataTypes.STRING(100), allowNull: false },
      proficiency: {
        type: DataTypes.ENUM('beginner', 'intermediate', 'advanced', 'expert'),
        defaultValue: 'intermediate',
        allowNull: false,
      },
      years_of_experience: { type: DataTypes.DECIMAL(4, 1), defaultValue: 1 },
    },
    { tableName: 'candidate_skills', underscored: true }
  );

  CandidateSkill.associate = (db) => {
    CandidateSkill.belongsTo(db.Candidate, { foreignKey: 'candidate_id', as: 'candidate' });
  };

  return CandidateSkill;
};
