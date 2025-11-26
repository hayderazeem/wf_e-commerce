import { DataTypes, Sequelize } from 'sequelize';
import { sequelize } from '../config/db.js';

const Category = sequelize.define('Category', {
  id: {
    type: DataTypes.UUID,
    primaryKey: true,
    defaultValue: Sequelize.literal('NEWID()') // DB generates GUID
  },
  name: { type: DataTypes.STRING(100), allowNull: false },
  parentId: { type: DataTypes.UUID, allowNull: true }
}, {
  tableName: 'Categories',
  timestamps: false,
  freezeTableName: true
});

export default Category;
