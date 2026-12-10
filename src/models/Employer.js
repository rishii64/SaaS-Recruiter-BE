module.exports = (sequelize, DataTypes) => {
  const Employer = sequelize.define(
    'Employer',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      company_name: { type: DataTypes.STRING(200), allowNull: false },
      industry: { type: DataTypes.STRING(120), allowNull: true },
      website: { type: DataTypes.STRING(255), allowNull: true },
      company_size: { type: DataTypes.STRING(60), allowNull: true },
      headquarters: { type: DataTypes.STRING(150), allowNull: true },
      contact_email: { type: DataTypes.STRING(255), allowNull: true },
      contact_phone: { type: DataTypes.STRING(30), allowNull: true },
      description: { type: DataTypes.TEXT, allowNull: true },
      logo_url: { type: DataTypes.STRING(500), allowNull: true },
      status: {
        type: DataTypes.ENUM('active', 'inactive', 'pending'),
        defaultValue: 'active',
        allowNull: false,
      },
      created_by: { type: DataTypes.UUID, allowNull: true },
    },
    { tableName: 'employers', underscored: true }
  );

  Employer.associate = (db) => {
    Employer.belongsToMany(db.User, {
      through: db.EmployerUser,
      foreignKey: 'employer_id',
      otherKey: 'user_id',
      as: 'users',
    });
    Employer.hasMany(db.CandidateEmployerShare, { foreignKey: 'employer_id', as: 'candidateShares' });
    Employer.hasMany(db.Interview, { foreignKey: 'employer_id', as: 'interviews' });
  };

  return Employer;
};
