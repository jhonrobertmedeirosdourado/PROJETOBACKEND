module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'User',
    {
      firstname: { type: DataTypes.STRING, allowNull: false },
      surname: { type: DataTypes.STRING, allowNull: false },
      email: { type: DataTypes.STRING, allowNull: false, unique: true },
      password: { type: DataTypes.STRING, allowNull: false }, // sempre o hash, nunca a senha pura
    },
    { tableName: 'users', timestamps: true, underscored: true }
  );
