import { DataTypes, Sequelize } from 'sequelize';
import { sequelize } from '../config/db.js';

const Coupon = sequelize.define('Coupon', {
  id: {
    type: DataTypes.UUID,
    primaryKey: true,
    defaultValue: Sequelize.literal('NEWID()')
  },
  code: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  discount: { type: DataTypes.DECIMAL(5,2), allowNull: false },
  // keep DATE type, maps to DATETIME2
  expiry: { type: DataTypes.DATE, allowNull: false },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, {
  tableName: 'Coupons',
  timestamps: false,
  freezeTableName: true
});

export default Coupon;
