import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import { Order, OrderItem, Product, User } from '../models/associations.js';

const router = Router();
const uuidRegex = /^[0-9a-fA-F-]{36}$/;

// Utility: handle validation errors
const handleValidation = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return true;
  }
  return false;
};

// ✅ PLACE ORDER
router.post('/',
  [
    body('userId').matches(uuidRegex).withMessage('Invalid user ID'),
    body('items').isArray({ min: 1 }).withMessage('Items must be an array with at least 1 product'),
    body('items.*.productId').matches(uuidRegex).withMessage('Invalid product ID'),
    body('items.*.quantity').isInt({ gt: 0 }).withMessage('Quantity must be greater than 0')
  ],
  async (req, res) => {
    if (handleValidation(req, res)) return;
    try {
      const { userId, items } = req.body;

      // Check user exists
      const user = await User.findByPk(userId);
      if (!user) return res.status(400).json({ error: 'User not found. Please provide a valid userId.' });

      // Fetch products once
      const products = await Product.findAll({ where: { id: items.map(i => i.productId) } });
      const productMap = Object.fromEntries(products.map(p => [p.id, p]));

      // Validate products & calculate total
      let totalAmount = 0;
      for (const item of items) {
        const product = productMap[item.productId];
        if (!product) return res.status(400).json({ error: `Product not found: ${item.productId}` });
        totalAmount += Number(product.price) * item.quantity;
      }

      // Create order
      const order = await Order.create({ userId, totalAmount });

      // Create order items
      for (const item of items) {
        const product = productMap[item.productId];
        await OrderItem.create({
          orderId: order.id,
          productId: item.productId,
          quantity: item.quantity,
          price: product.price
        });
      }

      res.status(201).json({ message: 'Order placed successfully', orderId: order.id, totalAmount });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ✅ GET USER ORDERS
router.get('/user/:userId',
  [param('userId').matches(uuidRegex).withMessage('Invalid user ID')],
  async (req, res) => {
    if (handleValidation(req, res)) return;
    try {
      const orders = await Order.findAll({
        where: { userId: req.params.userId },
        include: [{ model: OrderItem, as: 'items', include: [{ model: Product, as: 'product' }] }]
      });
      if (!orders || orders.length === 0) {
        return res.status(404).json({ message: 'No orders found for this user.' });
      }
      res.json(orders);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ✅ GET ALL ORDERS (Admin)
router.get('/', async (req, res) => {
  try {
    const orders = await Order.findAll({
      include: [{ model: OrderItem, as: 'items', include: [{ model: Product, as: 'product' }] }]
    });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✅ UPDATE ORDER STATUS
router.put('/:id',
  [
    param('id').matches(uuidRegex).withMessage('Invalid order ID'),
    body('status').isIn(['pending', 'processing', 'completed', 'cancelled']).withMessage('Invalid status')
  ],
  async (req, res) => {
    if (handleValidation(req, res)) return;
    try {
      const order = await Order.findByPk(req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found' });

      await order.update({ status: req.body.status });
      res.json({ message: 'Order status updated', order });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

export default router;
