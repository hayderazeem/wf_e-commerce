import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import { sequelize } from '../config/db.js';
import CartItem from '../models/CartItem.js';
import User from '../models/User.js';
import Product from '../models/Product.js';

const router = Router();
const uuidRegex = /^[0-9a-fA-F-]{36}$/;

const handleValidation = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
};

const nowLiteral = () => sequelize.literal('SYSDATETIME()');

// Helper: check FK existence
const ensureFks = async (userId, productId) => {
  const user = await User.findByPk(userId);
  if (!user) return { ok: false, error: 'User does not exist' };

  const product = await Product.findByPk(productId);
  if (!product) return { ok: false, error: 'Product does not exist' };

  return { ok: true, product };
};

// ADD item (upsert)
router.post('/',
  [
    body('userId').matches(uuidRegex),
    body('productId').matches(uuidRegex),
    body('quantity').isInt({ gt: 0 })
  ],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const { userId, productId, quantity } = req.body;

      const fkCheck = await ensureFks(userId, productId);
      if (!fkCheck.ok) return res.status(400).json({ error: fkCheck.error });

      let item = await CartItem.findOne({ where: { userId, productId } });
      if (item) {
        await item.update({ quantity: item.quantity + quantity, updatedAt: nowLiteral() });
        return res.json({ message: 'Cart updated', item });
      }

      item = await CartItem.create({ userId, productId, quantity });
      res.status(201).json({ message: 'Item added to cart', item });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// GET cart for user (with product info and totals)
router.get('/user/:userId',
  [param('userId').matches(uuidRegex).withMessage('Invalid user ID')],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const items = await CartItem.findAll({
        where: { userId: req.params.userId },
        include: [{ model: Product, as: 'product', attributes: ['id', 'name', 'price'] }]
      });

      // ✅ Empty cart check
      if (items.length === 0) {
        return res.json({ message: 'Cart is empty', items: [] });
      }

      // Aggregate summary if items exist
      const summary = items.reduce((acc, it) => {
        const price = it.product?.price ? Number(it.product.price) : 0;
        acc.totalItems += it.quantity;
        acc.totalAmount += price * it.quantity;
        return acc;
      }, { totalItems: 0, totalAmount: 0 });

      res.json({ items, summary });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// UPDATE quantity
router.put('/:id',
  [
    param('id').matches(uuidRegex),
    body('quantity').isInt({ gt: 0 })
  ],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const item = await CartItem.findByPk(req.params.id);
      if (!item) return res.status(404).json({ error: 'Cart item not found' });

      await item.update({ quantity: req.body.quantity, updatedAt: nowLiteral() });
      res.json({ message: 'Cart item updated', item });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// REMOVE item
router.delete('/:id',
  [param('id').matches(uuidRegex)],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const item = await CartItem.findByPk(req.params.id);
      if (!item) return res.status(404).json({ error: 'Cart item not found' });

      await item.destroy();
      res.json({ message: 'Cart item removed' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// CLEAR cart for user
router.delete('/user/:userId',
  [param('userId').matches(uuidRegex)],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const count = await CartItem.destroy({ where: { userId: req.params.userId } });
      res.json({ message: 'Cart cleared', removed: count });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

export default router;
