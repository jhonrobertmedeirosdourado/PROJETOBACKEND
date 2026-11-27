const { Sequelize, DataTypes } = require('sequelize');
const config = require('../config/config')[process.env.NODE_ENV || 'development'];

const sequelize = new Sequelize(config.database, config.username, config.password, config);

const User = require('./User')(sequelize, DataTypes);
const Category = require('./Category')(sequelize, DataTypes);
const Product = require('./Product')(sequelize, DataTypes);
const ProductImage = require('./ProductImage')(sequelize, DataTypes);
const ProductOption = require('./ProductOption')(sequelize, DataTypes);
const ProductCategory = require('./ProductCategory')(sequelize, DataTypes);

// Relacionamentos (1:N e N:N via product_categories)
Product.hasMany(ProductImage, { as: 'images', foreignKey: 'product_id', onDelete: 'CASCADE' });
ProductImage.belongsTo(Product, { foreignKey: 'product_id' });

Product.hasMany(ProductOption, { as: 'options', foreignKey: 'product_id', onDelete: 'CASCADE' });
ProductOption.belongsTo(Product, { foreignKey: 'product_id' });

Product.hasMany(ProductCategory, { as: 'productCategories', foreignKey: 'product_id', onDelete: 'CASCADE' });
Category.hasMany(ProductCategory, { foreignKey: 'category_id', onDelete: 'CASCADE' });
ProductCategory.belongsTo(Product, { foreignKey: 'product_id' });
ProductCategory.belongsTo(Category, { foreignKey: 'category_id' });

module.exports = { sequelize, Sequelize, User, Category, Product, ProductImage, ProductOption, ProductCategory };
