module.exports = (sequelize, DataTypes) => {
  const CandidateEducation = sequelize.define(
    'CandidateEducation',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      candidate_id: { type: DataTypes.UUID, allowNull: false },
      institution: { type: DataTypes.STRING(200), allowNull: false },
      degree: { type: DataTypes.STRING(150), allowNull: false },
      field_of_study: { type: DataTypes.STRING(150), allowNull: true },
      start_year: { type: DataTypes.INTEGER, allowNull: true },
      end_year: { type: DataTypes.INTEGER, allowNull: true },
      start_date: { type: DataTypes.DATEONLY, allowNull: true },
      end_date: { type: DataTypes.DATEONLY, allowNull: true },
      grade: { type: DataTypes.STRING(50), allowNull: true },
      description: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'candidate_education', underscored: true }
  );

  CandidateEducation.associate = (db) => {
    CandidateEducation.belongsTo(db.Candidate, { foreignKey: 'candidate_id', as: 'candidate' });
  };

  return CandidateEducation;
};
