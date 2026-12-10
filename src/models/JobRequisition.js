module.exports = (sequelize, DataTypes) => {
  const JobRequisition = sequelize.define(
    'JobRequisition',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      employer_id: { type: DataTypes.UUID, allowNull: false },
      requested_by: { type: DataTypes.UUID, allowNull: false },
      title: { type: DataTypes.STRING(200), allowNull: false },
      department: { type: DataTypes.STRING(120), allowNull: true },
      location: { type: DataTypes.STRING(150), allowNull: false },
      latitude: { type: DataTypes.DECIMAL(9, 6), allowNull: true },
      longitude: { type: DataTypes.DECIMAL(9, 6), allowNull: true },
      employment_type: {
        type: DataTypes.ENUM('full_time', 'part_time', 'contract', 'internship', 'remote'),
        defaultValue: 'full_time',
        allowNull: false,
      },
      experience_min: { type: DataTypes.DECIMAL(4, 1), defaultValue: 0 },
      experience_max: { type: DataTypes.DECIMAL(4, 1), allowNull: true },
      salary_range: { type: DataTypes.STRING(100), allowNull: true },
      openings_count: { type: DataTypes.INTEGER, defaultValue: 1, allowNull: false },
      skills_required: { type: DataTypes.JSONB, defaultValue: [] },
      description: { type: DataTypes.TEXT, allowNull: true },
      status: {
        type: DataTypes.ENUM('submitted', 'approved', 'posted', 'rejected', 'closed'),
        defaultValue: 'submitted',
        allowNull: false,
      },
      hr_remarks: { type: DataTypes.TEXT, allowNull: true },
      reviewed_by: { type: DataTypes.UUID, allowNull: true },
      reviewed_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'job_requisitions', underscored: true }
  );

  JobRequisition.associate = (db) => {
    JobRequisition.belongsTo(db.Employer, { foreignKey: 'employer_id', as: 'employer' });
    JobRequisition.belongsTo(db.User, { foreignKey: 'requested_by', as: 'requester' });
    JobRequisition.belongsTo(db.User, { foreignKey: 'reviewed_by', as: 'reviewer' });
    JobRequisition.hasOne(db.JobPost, { foreignKey: 'requisition_id', as: 'jobPost' });
  };

  return JobRequisition;
};
