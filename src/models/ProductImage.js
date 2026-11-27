module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'ProductImage',
    {
      product_id: { type: DataTypes.INTEGER, allowNull: false },
      enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      path: { type: DataTypes.STRING, allowNull: false }, // caminho relativo dentro de public/media
    },
    { tableName: 'product_images', timestamps: false }
  );
