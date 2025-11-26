import { DataTypes, Sequelize } from 'sequelize';
import { sequelize } from '../config/db.js';
import Product from './Product.js';

const CartItem = sequelize.define('CartItem', {
  id: {
    type: DataTypes.UUID,
    primaryKey: true,
    defaultValue: Sequelize.literal('NEWID()')
  },
  userId: { type: DataTypes.UUID, allowNull: false },
  productId: { type: DataTypes.UUID, allowNull: false },
  quantity: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
  createdAt: { type: DataTypes.DATE, defaultValue: Sequelize.literal('SYSDATETIME()') },
  updatedAt: { type: DataTypes.DATE, defaultValue: Sequelize.literal('SYSDATETIME()') }
}, {
  tableName: 'CartItems',
  timestamps: false,
  freezeTableName: true
});

export default CartItem;
