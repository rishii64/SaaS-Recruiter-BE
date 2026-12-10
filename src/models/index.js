const { Sequelize, DataTypes } = require('sequelize');
const dbConfig = require('../config/database');

const env = process.env.NODE_ENV || 'development';
const cfg = dbConfig[env];

const sequelize = cfg.use_env_variable
  ? new Sequelize(process.env[cfg.use_env_variable], cfg)
  : new Sequelize(cfg.database, cfg.username, cfg.password, cfg);

const db = {
  sequelize,
  Sequelize,
  User: require('./User')(sequelize, DataTypes),
  Role: require('./Role')(sequelize, DataTypes),
  Permission: require('./Permission')(sequelize, DataTypes),
  RolePermission: require('./RolePermission')(sequelize, DataTypes),
  UserRole: require('./UserRole')(sequelize, DataTypes),
  CandidateInvitation: require('./CandidateInvitation')(sequelize, DataTypes),
  Candidate: require('./Candidate')(sequelize, DataTypes),
  CandidateEducation: require('./CandidateEducation')(sequelize, DataTypes),
  CandidateExperience: require('./CandidateExperience')(sequelize, DataTypes),
  CandidateSkill: require('./CandidateSkill')(sequelize, DataTypes),
  CandidateDocument: require('./CandidateDocument')(sequelize, DataTypes),
  CandidateStatusHistory: require('./CandidateStatusHistory')(sequelize, DataTypes),
  Employer: require('./Employer')(sequelize, DataTypes),
  EmployerUser: require('./EmployerUser')(sequelize, DataTypes),
  CandidateEmployerShare: require('./CandidateEmployerShare')(sequelize, DataTypes),
  Interview: require('./Interview')(sequelize, DataTypes),
  InterviewFeedback: require('./InterviewFeedback')(sequelize, DataTypes),
  SalesLead: require('./SalesLead')(sequelize, DataTypes),
  LeadActivity: require('./LeadActivity')(sequelize, DataTypes),
  Notification: require('./Notification')(sequelize, DataTypes),
  EmailLog: require('./EmailLog')(sequelize, DataTypes),
  PasswordResetToken: require('./PasswordResetToken')(sequelize, DataTypes),
  AuditLog: require('./AuditLog')(sequelize, DataTypes),
  SystemSetting: require('./SystemSetting')(sequelize, DataTypes),
  JobRequisition: require('./JobRequisition')(sequelize, DataTypes),
  JobPost: require('./JobPost')(sequelize, DataTypes),
  JobApplication: require('./JobApplication')(sequelize, DataTypes),
};

Object.values(db).forEach((model) => {
  if (model && typeof model.associate === 'function') {
    model.associate(db);
  }
});

module.exports = db;
