module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: { type: DataTypes.STRING(50), unique: true, allowNull: true },
      email: { type: DataTypes.STRING(255), unique: true, allowNull: false },
      password_hash: { type: DataTypes.STRING(255), allowNull: false },
      full_name: { type: DataTypes.STRING(150), allowNull: false },
      phone: { type: DataTypes.STRING(30), allowNull: true },
      avatar_url: { type: DataTypes.STRING(500), allowNull: true },
      is_active: { type: DataTypes.BOOLEAN, defaultValue: true, allowNull: false },
      last_login_at: { type: DataTypes.DATE, allowNull: true },
      refresh_token_hash: { type: DataTypes.STRING(255), allowNull: true },
    },
    { tableName: 'users', underscored: true }
  );

  User.associate = (db) => {
    User.belongsToMany(db.Role, {
      through: db.UserRole,
      foreignKey: 'user_id',
      otherKey: 'role_id',
      as: 'roles',
    });
    User.hasOne(db.Candidate, { foreignKey: 'user_id', as: 'candidateProfile' });
    User.belongsToMany(db.Employer, {
      through: db.EmployerUser,
      foreignKey: 'user_id',
      otherKey: 'employer_id',
      as: 'employers',
    });
    User.hasMany(db.CandidateInvitation, { foreignKey: 'invited_by', as: 'sentInvitations' });
    User.hasMany(db.SalesLead, { foreignKey: 'assigned_to', as: 'assignedLeads' });
    User.hasMany(db.Notification, { foreignKey: 'user_id', as: 'notifications' });
    User.hasMany(db.AuditLog, { foreignKey: 'user_id', as: 'auditLogs' });
  };

  return User;
};
