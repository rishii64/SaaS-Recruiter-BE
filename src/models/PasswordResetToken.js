module.exports = (sequelize, DataTypes) => {
  const PasswordResetToken = sequelize.define(
    'PasswordResetToken',
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: { type: DataTypes.UUID, allowNull: false },
      token_hash: { type: DataTypes.STRING(255), unique: true, allowNull: false },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      used_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'password_reset_tokens', underscored: true }
  );

  PasswordResetToken.associate = (db) => {
    PasswordResetToken.belongsTo(db.User, { foreignKey: 'user_id', as: 'user' });
  };

  return PasswordResetToken;
};
