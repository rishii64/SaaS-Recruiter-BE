module.exports = (sequelize, DataTypes) => {
  const Candidate = sequelize.define(
    'Candidate',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: { type: DataTypes.UUID, allowNull: true, unique: true },
      invitation_id: { type: DataTypes.UUID, allowNull: true },
      created_by: { type: DataTypes.UUID, allowNull: true },
      full_name: { type: DataTypes.STRING(150), allowNull: false },
      email: { type: DataTypes.STRING(255), unique: true, allowNull: false },
      phone: { type: DataTypes.STRING(30), allowNull: true },
      location: { type: DataTypes.STRING(150), allowNull: true },
      headline: { type: DataTypes.STRING(255), allowNull: true },
      summary: { type: DataTypes.TEXT, allowNull: true },
      total_experience_years: { type: DataTypes.DECIMAL(4, 1), defaultValue: 0, allowNull: false },
      current_salary: { type: DataTypes.STRING(60), allowNull: true },
      expected_salary: { type: DataTypes.STRING(60), allowNull: true },
      notice_period: { type: DataTypes.STRING(60), allowNull: true },
      preferred_roles: { type: DataTypes.JSONB, defaultValue: [] },
      preferred_locations: { type: DataTypes.JSONB, defaultValue: [] },
      status: {
        type: DataTypes.ENUM(
          'new',
          'screening',
          'shortlisted',
          'interviewing',
          'offered',
          'hired',
          'rejected',
          'on_hold'
        ),
        defaultValue: 'new',
        allowNull: false,
      },
      profile_completion: { type: DataTypes.INTEGER, defaultValue: 0, allowNull: false },
      photo_url: { type: DataTypes.STRING(500), allowNull: true },
      resume_url: { type: DataTypes.STRING(500), allowNull: true },
      source: { type: DataTypes.STRING(60), defaultValue: 'invitation' },
    },
    { tableName: 'candidates', underscored: true }
  );

  Candidate.associate = (db) => {
    Candidate.belongsTo(db.User, { foreignKey: 'user_id', as: 'user' });
    Candidate.belongsTo(db.User, { foreignKey: 'created_by', as: 'creator' });
    Candidate.belongsTo(db.CandidateInvitation, { foreignKey: 'invitation_id', as: 'invitation' });
    Candidate.hasMany(db.CandidateEducation, { foreignKey: 'candidate_id', as: 'education' });
    Candidate.hasMany(db.CandidateExperience, { foreignKey: 'candidate_id', as: 'experience' });
    Candidate.hasMany(db.CandidateSkill, { foreignKey: 'candidate_id', as: 'skills' });
    Candidate.hasMany(db.CandidateDocument, { foreignKey: 'candidate_id', as: 'documents' });
    Candidate.hasMany(db.CandidateStatusHistory, { foreignKey: 'candidate_id', as: 'statusHistory' });
    Candidate.hasMany(db.CandidateEmployerShare, { foreignKey: 'candidate_id', as: 'employerShares' });
    Candidate.hasMany(db.Interview, { foreignKey: 'candidate_id', as: 'interviews' });
  };

  return Candidate;
};
