import { DataTypes, Sequelize } from 'sequelize';
import { sequelize } from '../config/db.js';
import User from './User.js';
import Product from './Product.js';

const Wishlist = sequelize.define('Wishlist', {
  id: {
    type: DataTypes.UUID,
    primaryKey: true,
    defaultValue: Sequelize.literal('NEWID()')
  },
  userId: { type: DataTypes.UUID, allowNull: false },
  productId: { type: DataTypes.UUID, allowNull: false }
}, {
  tableName: 'Wishlist',
  timestamps: false,
  freezeTableName: true
});

// Associations
Wishlist.belongsTo(User, { foreignKey: 'userId' });
Wishlist.belongsTo(Product, { foreignKey: 'productId' });

User.hasMany(Wishlist, { foreignKey: 'userId' });
Product.hasMany(Wishlist, { foreignKey: 'productId' });

export default Wishlist;
