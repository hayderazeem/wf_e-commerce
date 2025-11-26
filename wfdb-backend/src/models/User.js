import { DataTypes, Sequelize } from 'sequelize';
import { sequelize } from '../config/db.js';

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    
    // defaultValue: DataTypes.UUIDV4  👈 optional, only if DB doesn't generate NEWID()
    primaryKey: true,
    defaultValue: Sequelize.literal('NEWID()'), // 👈 DB default NEWID()
    // autoIncrement:false,// 👈 important: no auto increment
    // allowNull: true         // 👈 allowNull true so Sequelize can skip it
    // no defaultValue here, DB will generate NEWID()
  },
  name: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING(255), allowNull: false },
  role: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'user',
    validate: { isIn: [['user', 'admin', 'customer']] }
  }
}, {
  tableName: 'Users',
  timestamps: false,       // 👈 disable auto createdAt/updatedAt
  freezeTableName: true    // 👈 exact table name match
});

export default User;
