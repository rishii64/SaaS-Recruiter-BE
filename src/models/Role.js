module.exports = (sequelize, DataTypes) => {
  const Role = sequelize.define(
    'Role',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      name: { type: DataTypes.STRING(50), unique: true, allowNull: false },
      display_name: { type: DataTypes.STRING(100), allowNull: false },
      description: { type: DataTypes.TEXT, allowNull: true },
      is_system: { type: DataTypes.BOOLEAN, defaultValue: true, allowNull: false },
    },
    { tableName: 'roles', underscored: true }
  );

  Role.associate = (db) => {
    Role.belongsToMany(db.User, {
      through: db.UserRole,
      foreignKey: 'role_id',
      otherKey: 'user_id',
      as: 'users',
    });
    Role.belongsToMany(db.Permission, {
      through: db.RolePermission,
      foreignKey: 'role_id',
      otherKey: 'permission_id',
      as: 'permissions',
    });
  };

  return Role;
};
