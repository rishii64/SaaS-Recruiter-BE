module.exports = (sequelize, DataTypes) => {
  const CandidateDocument = sequelize.define(
    'CandidateDocument',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      candidate_id: { type: DataTypes.UUID, allowNull: false },
      document_type: {
        type: DataTypes.ENUM('resume', 'photo', 'certificate', 'id_proof', 'other'),
        defaultValue: 'other',
        allowNull: false,
      },
      file_name: { type: DataTypes.STRING(255), allowNull: false },
      original_name: { type: DataTypes.STRING(255), allowNull: false },
      mime_type: { type: DataTypes.STRING(120), allowNull: false },
      file_size: { type: DataTypes.INTEGER, allowNull: false },
      file_path: { type: DataTypes.STRING(500), allowNull: false },
      uploaded_by: { type: DataTypes.UUID, allowNull: true },
    },
    { tableName: 'candidate_documents', underscored: true }
  );

  CandidateDocument.associate = (db) => {
    CandidateDocument.belongsTo(db.Candidate, { foreignKey: 'candidate_id', as: 'candidate' });
    CandidateDocument.belongsTo(db.User, { foreignKey: 'uploaded_by', as: 'uploader' });
  };

  return CandidateDocument;
};
