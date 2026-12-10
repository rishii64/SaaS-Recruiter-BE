module.exports = (sequelize, DataTypes) => {
  const JobApplication = sequelize.define(
    'JobApplication',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      job_post_id: { type: DataTypes.UUID, allowNull: false },
      candidate_id: { type: DataTypes.UUID, allowNull: false },
      cover_note: { type: DataTypes.TEXT, allowNull: true },
      status: {
        type: DataTypes.ENUM('applied', 'onboarding', 'shortlisted', 'interviewing', 'offered', 'hired', 'rejected'),
        defaultValue: 'onboarding',
        allowNull: false,
      },
      onboarding_started_at: { type: DataTypes.DATE, allowNull: true },
      applied_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, allowNull: false },
    },
    { tableName: 'job_applications', underscored: true }
  );

  JobApplication.associate = (db) => {
    JobApplication.belongsTo(db.JobPost, { foreignKey: 'job_post_id', as: 'jobPost' });
    JobApplication.belongsTo(db.Candidate, { foreignKey: 'candidate_id', as: 'candidate' });
  };

  return JobApplication;
};
