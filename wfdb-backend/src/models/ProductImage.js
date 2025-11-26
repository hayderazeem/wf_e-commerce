import { DataTypes, Sequelize } from 'sequelize';
import { sequelize } from '../config/db.js';
import Product from './Product.js';

const ProductImage = sequelize.define('ProductImage', {
  id: {
    type: DataTypes.UUID,
    primaryKey: true,
    defaultValue: Sequelize.literal('NEWID()')
  },
  productId: { type: DataTypes.UUID, allowNull: false },
  imageUrl: { type: DataTypes.STRING(500), allowNull: false }
}, {
  tableName: 'ProductImages',
  timestamps: false,
  freezeTableName: true
});


export default ProductImage;
