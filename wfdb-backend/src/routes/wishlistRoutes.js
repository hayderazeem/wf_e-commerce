import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import Wishlist from '../models/Wishlist.js';
import User from '../models/User.js';
import Product from '../models/Product.js';

const router = Router();
const uuidRegex = /^[0-9a-fA-F-]{36}$/;

// Utility: handle validation errors
const handleValidation = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
};

// ADD to wishlist
router.post('/',
  [
    body('userId').matches(uuidRegex).withMessage('Invalid user ID'),
    body('productId').matches(uuidRegex).withMessage('Invalid product ID')
  ],
  async (req, res) => {
    const err = handleValidation(req, res); if (err) return;
    try {
      const { userId, productId } = req.body;

      // Check user exists
      const user = await User.findByPk(userId);
      if (!user) return res.status(400).json({ error: 'User not found' });

      // Check product exists
      const product = await Product.findByPk(productId);
      if (!product) return res.status(400).json({ error: 'Product not found' });

      // Check if already in wishlist
      const existing = await Wishlist.findOne({ where: { userId, productId } });
      if (existing) return res.status(400).json({ error: 'Product already in wishlist' });

      const wishlist = await Wishlist.create({ userId, productId });
      res.status(201).json({ message: 'Product added to wishlist', wishlist });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// GET user wishlist
router.get('/user/:userId',
  [param('userId').matches(uuidRegex).withMessage('Invalid user ID')],
  async (req, res) => {
    const err = handleValidation(req, res); if (err) return;
    try {
      const wishlist = await Wishlist.findAll({
        where: { userId: req.params.userId },
        include: [Product]
      });

      if (!wishlist || wishlist.length === 0) {
        return res.status(404).json({ message: 'No products found in wishlist for this user.' });
      }

      res.json(wishlist);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// REMOVE from wishlist
router.delete('/:id',
  [param('id').matches(uuidRegex).withMessage('Invalid wishlist ID')],
  async (req, res) => {
    const err = handleValidation(req, res); if (err) return;
    try {
      const wishlistItem = await Wishlist.findByPk(req.params.id);
      if (!wishlistItem) return res.status(404).json({ error: 'Wishlist item not found' });

      await wishlistItem.destroy();
      res.json({ message: 'Product removed from wishlist' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

export default router;
