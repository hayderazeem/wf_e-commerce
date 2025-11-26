import { DataTypes, Sequelize } from 'sequelize';
import { sequelize } from '../config/db.js';
import User from './User.js';

const Order = sequelize.define('Order', {
  id: {
    type: DataTypes.UUID,
    primaryKey: true,
    defaultValue: Sequelize.literal('NEWID()')
  },
  userId: { type: DataTypes.UUID, allowNull: false },
  totalAmount: { type: DataTypes.DECIMAL(10,2), allowNull: false },
  status: { type: DataTypes.STRING(50), defaultValue: 'pending' },
  createdAt: { type: DataTypes.DATE, defaultValue: Sequelize.literal('GETDATE()') }
}, {
  tableName: 'Orders',
  timestamps: false,
  freezeTableName: true
});



export default Order;
