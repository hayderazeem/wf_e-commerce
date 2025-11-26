import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testConnection, sequelize } from './src/config/db.js';
import healthRoutes from './src/routes/healthRoutes.js';
import productRoutes from './src/routes/productRoutes.js';
import authRoutes from './src/routes/authRoutes.js';
import categoryRoutes from './src/routes/categoryRoutes.js';
import orderRoutes from './src/routes/orderRoutes.js';
import wishlistRoutes from './src/routes/wishlistRoutes.js';
import couponRoutes from './src/routes/couponRoutes.js';
import cartRoutes from './src/routes/cartRoutes.js';
import paymentRoutes from './src/routes/paymentRoutes.js';
import productImageRoutes from './src/routes/productImageRoutes.js';
import { errorHandler } from './src/middleware/errorHandler.js';



dotenv.config();
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/product-images', productImageRoutes);
// Static serving of uploads
app.use('/uploads', express.static('uploads'));

// ✅ Error handler must be the LAST middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Start server only after DB connection test
(async () => {
  await testConnection();
  //await sequelize.sync({ alter: true }); // Sync models with DB
  console.log('✅ Models synced with DB');

  app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
  });
})();
