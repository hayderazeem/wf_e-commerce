import { DataTypes, Sequelize } from 'sequelize';
import { sequelize } from '../config/db.js';
import Order from './Order.js';

const Payment = sequelize.define('Payment', {
  id: {
    type: DataTypes.UUID,
    primaryKey: true,
    defaultValue: Sequelize.literal('NEWID()')
  },
  orderId: { type: DataTypes.UUID, allowNull: false, unique: true },
  method: { type: DataTypes.STRING(50), allowNull: false },
  transactionId: { type: DataTypes.STRING(100), allowNull: true },
  status: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'pending' }
}, {
  tableName: 'Payments',
  timestamps: false,
  freezeTableName: true
});

// ✅ Association: Payment belongs to Order
Payment.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

export default Payment;
