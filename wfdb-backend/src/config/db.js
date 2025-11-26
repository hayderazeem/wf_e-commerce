import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config();

const { DB_NAME, DB_USER, DB_PASS, DB_HOST, DB_PORT, NODE_ENV } = process.env;

export const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
  host: DB_HOST,
  port: Number(DB_PORT),
  dialect: 'mssql',
  dialectOptions: {
    options: {
      encrypt: false // Azure SQL/SSL use kar rahe ho to true kar do
    }
  },
  logging: NODE_ENV === 'development' ? console.log : false
});

export async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('✅ MS SQL connection established.');
  } catch (err) {
    console.error('❌ MS SQL connection failed:', err.message);
    process.exit(1);
  }
}
