module.exports = (sequelize, DataTypes) => {
  const JobPost = sequelize.define(
    'JobPost',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      requisition_id: { type: DataTypes.UUID, allowNull: true },
      employer_id: { type: DataTypes.UUID, allowNull: false },
      posted_by: { type: DataTypes.UUID, allowNull: true },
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
        type: DataTypes.ENUM('open', 'paused', 'closed'),
        defaultValue: 'open',
        allowNull: false,
      },
      published_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, allowNull: false },
    },
    { tableName: 'job_posts', underscored: true }
  );

  JobPost.associate = (db) => {
    JobPost.belongsTo(db.JobRequisition, { foreignKey: 'requisition_id', as: 'requisition' });
    JobPost.belongsTo(db.Employer, { foreignKey: 'employer_id', as: 'employer' });
    JobPost.belongsTo(db.User, { foreignKey: 'posted_by', as: 'poster' });
    JobPost.hasMany(db.JobApplication, { foreignKey: 'job_post_id', as: 'applications' });
  };

  return JobPost;
};
