import { Router } from 'express';
// import Product from '../models/Product.js';
import Category from '../models/Category.js'; // 👈 assume you have Category model
import { body, param, validationResult } from 'express-validator';
import { Product, ProductImage } from '../models/associations.js';

const router = Router();

// Helper: validate UUID format
const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

// GET all products with images(mobile + dashboard)
router.get('/', async (req, res, next) => {
  try {
    const products = await Product.findAll({
      include: [{ model: ProductImage, as: 'images' }]
    });
    res.json(products);
  } catch (err) {
    next(err);
  }
});

// GET single product by ID
router.get('/:id',
      [
    param('id').matches(uuidRegex).withMessage('Invalid product ID format')
  ],
    async (req, res) => {
        const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{ model: ProductImage, as: 'images' }]
    });
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE product (dashboard only)
router.post(
  '/',
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('price').isFloat({ gt: 0 }).withMessage('Price must be greater than 0'),
    body('stock').isInt({ gt: 0 }).withMessage('Stock must be greater than 0'),
    body('categoryId').matches(uuidRegex).withMessage('Invalid category ID format')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
// check category exists
      const category = await Category.findByPk(req.body.categoryId);
      if (!category) return res.status(400).json({ error: 'Category not found. Please select a valid category.' });
     const product = await Product.create(req.body);
      res.json({ message: 'Product created', product });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// UPDATE product
router.put('/:id',
      [
    param('id').matches(uuidRegex).withMessage('Invalid product ID format'),
    body('name').optional().notEmpty().withMessage('Name cannot be empty'),
    body('price').optional().isFloat({ gt: 0 }).withMessage('Price must be greater than 0'),
    body('stock').optional().isInt({ gt: 0 }).withMessage('Stock must be greater than 0'),
    body('categoryId').optional().matches(uuidRegex).withMessage('Invalid category ID format')
  ],
    
    async (req, res) => {
        const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });


      // if categoryId provided, validate it
      if (req.body.categoryId) {
        const category = await Category.findByPk(req.body.categoryId);
        if (!category) return res.status(400).json({ error: 'Category not found. Please select a valid category.' });
      }

    await product.update(req.body);
    res.json({ message: 'Product updated', product });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE product
router.delete('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    await product.destroy();
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
