module.exports = (sequelize, DataTypes) => {
  const EmployerUser = sequelize.define(
    'EmployerUser',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      employer_id: { type: DataTypes.UUID, allowNull: false },
      user_id: { type: DataTypes.UUID, allowNull: false },
      designation: { type: DataTypes.STRING(120), allowNull: true },
      is_primary: { type: DataTypes.BOOLEAN, defaultValue: false, allowNull: false },
    },
    { tableName: 'employer_users', underscored: true }
  );
  return EmployerUser;
};
