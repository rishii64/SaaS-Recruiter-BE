module.exports = (sequelize, DataTypes) => {
  const Interview = sequelize.define(
    'Interview',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      candidate_id: { type: DataTypes.UUID, allowNull: false },
      employer_id: { type: DataTypes.UUID, allowNull: false },
      share_id: { type: DataTypes.UUID, allowNull: true },
      scheduled_by: { type: DataTypes.UUID, allowNull: true },
      interview_type: {
        type: DataTypes.ENUM('phone', 'video', 'technical', 'onsite', 'hr'),
        defaultValue: 'video',
        allowNull: false,
      },
      scheduled_at: { type: DataTypes.DATE, allowNull: false },
      duration_minutes: { type: DataTypes.INTEGER, defaultValue: 45, allowNull: false },
      meeting_link: { type: DataTypes.STRING(500), allowNull: true },
      location: { type: DataTypes.STRING(200), allowNull: true },
      status: {
        type: DataTypes.ENUM('scheduled', 'completed', 'cancelled', 'rescheduled'),
        defaultValue: 'scheduled',
        allowNull: false,
      },
      notes: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'interviews', underscored: true }
  );

  Interview.associate = (db) => {
    Interview.belongsTo(db.Candidate, { foreignKey: 'candidate_id', as: 'candidate' });
    Interview.belongsTo(db.Employer, { foreignKey: 'employer_id', as: 'employer' });
    Interview.belongsTo(db.User, { foreignKey: 'scheduled_by', as: 'scheduler' });
    Interview.hasMany(db.InterviewFeedback, { foreignKey: 'interview_id', as: 'feedback' });
  };

  return Interview;
};
