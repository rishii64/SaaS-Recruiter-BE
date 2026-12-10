module.exports = (sequelize, DataTypes) => {
  const InterviewFeedback = sequelize.define(
    'InterviewFeedback',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      interview_id: { type: DataTypes.UUID, allowNull: false },
      reviewer_id: { type: DataTypes.UUID, allowNull: true },
      rating: { type: DataTypes.INTEGER, allowNull: false },
      technical_score: { type: DataTypes.INTEGER, allowNull: true },
      communication_score: { type: DataTypes.INTEGER, allowNull: true },
      cultural_fit_score: { type: DataTypes.INTEGER, allowNull: true },
      recommendation: {
        type: DataTypes.ENUM('strong_hire', 'hire', 'hold', 'no_hire'),
        allowNull: false,
      },
      comments: { type: DataTypes.TEXT, allowNull: true },
    },
    { tableName: 'interview_feedback', underscored: true }
  );

  InterviewFeedback.associate = (db) => {
    InterviewFeedback.belongsTo(db.Interview, { foreignKey: 'interview_id', as: 'interview' });
    InterviewFeedback.belongsTo(db.User, { foreignKey: 'reviewer_id', as: 'reviewer' });
  };

  return InterviewFeedback;
};
