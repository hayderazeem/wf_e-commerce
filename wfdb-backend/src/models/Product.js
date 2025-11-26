import { DataTypes, Sequelize } from 'sequelize';
import { sequelize } from '../config/db.js';
import ProductImage from './ProductImage.js';

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.UUID,
    primaryKey: true,
    defaultValue: Sequelize.literal('NEWID()') // DB will generate GUID
  },
  name: { type: DataTypes.STRING(100), allowNull: false },
  description: { type: DataTypes.TEXT },
  price: { type: DataTypes.DECIMAL(10,2), allowNull: false },
  stock: { type: DataTypes.INTEGER, defaultValue: 0 },
  categoryId: { type: DataTypes.UUID, allowNull: false }
}, {
  tableName: 'Products',
  timestamps: false,
  freezeTableName: true
});


export default Product;
