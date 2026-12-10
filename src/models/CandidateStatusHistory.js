module.exports = (sequelize, DataTypes) => {
  const CandidateStatusHistory = sequelize.define(
    'CandidateStatusHistory',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      candidate_id: { type: DataTypes.UUID, allowNull: false },
      previous_status: { type: DataTypes.STRING(50), allowNull: true },
      new_status: { type: DataTypes.STRING(50), allowNull: false },
      remarks: { type: DataTypes.TEXT, allowNull: true },
      changed_by: { type: DataTypes.UUID, allowNull: true },
    },
    { tableName: 'candidate_status_history', underscored: true }
  );

  CandidateStatusHistory.associate = (db) => {
    CandidateStatusHistory.belongsTo(db.Candidate, { foreignKey: 'candidate_id', as: 'candidate' });
    CandidateStatusHistory.belongsTo(db.User, { foreignKey: 'changed_by', as: 'changer' });
  };

  return CandidateStatusHistory;
};
