import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import { Category, Product } from '../models/associations.js';

const router = Router();
const uuidRegex = /^[0-9a-fA-F-]{36}$/;

// Utility: handle validation errors
const handleValidation = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
};

// GET all categories (with Products)
router.get('/', async (req, res) => {
  try {
    const categories = await Category.findAll(
      {
      include: [{ model: Product, as: 'products' }]
    }
    );
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single category
router.get('/:id',
  [param('id').matches(uuidRegex).withMessage('Invalid category ID format')],
  async (req, res) => {
    const err = handleValidation(req, res); if (err) return;
    try {
      const category = await Category.findByPk(req.params.id
        , {
        include: [{ model: Product, as: 'products' }]
      }
      );
      if (!category) return res.status(404).json({ error: 'Category not found' });
      res.json(category);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// CREATE category
router.post('/',
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('parentId').optional().matches(uuidRegex).withMessage('Invalid parentId format')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      let { name, parentId } = req.body;

      // If parentId provided, validate it
      if (parentId) {
        const parentCategory = await Category.findByPk(parentId);
        if (!parentCategory) {
          return res.status(400).json({ error: 'Parent category not found' });
        }
        if (parentCategory.parentId !== null) {
          return res.status(400).json({ error: 'ParentId must be a main category, not a sub-category' });
        }
      }

      const category = await Category.create({ name, parentId: parentId || null });
      res.status(201).json({ message: 'Category created', category });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);


// UPDATE category
router.put('/:id',
  [
    param('id').matches(uuidRegex).withMessage('Invalid category ID format'),
    body('name').optional().notEmpty().withMessage('Name cannot be empty'),
    body('parentId').optional().matches(uuidRegex).withMessage('Invalid parentId format')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const category = await Category.findByPk(req.params.id);
      if (!category) return res.status(404).json({ error: 'Category not found' });

      const { name, parentId } = req.body;

      // Validate parentId if provided
      if (parentId) {
        if (parentId === category.id) {
          return res.status(400).json({ error: 'Category cannot be its own parent' });
        }
        const parentCategory = await Category.findByPk(parentId);
        if (!parentCategory) {
          return res.status(400).json({ error: 'Parent category not found' });
        }
        if (parentCategory.parentId !== null) {
          return res.status(400).json({ error: 'ParentId must be a main category, not a sub-category' });
        }
      }

      await category.update({
        ...(name !== undefined && { name }),
        ...(parentId !== undefined && { parentId })
      });

      res.json({ message: 'Category updated', category });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);


// DELETE category
router.delete('/:id',
  [param('id').matches(uuidRegex).withMessage('Invalid category ID format')],
  async (req, res) => {
    const err = handleValidation(req, res); if (err) return;
    try {
      const category = await Category.findByPk(req.params.id);
      if (!category) return res.status(404).json({ error: 'Category not found' });

      await category.destroy();
      res.json({ message: 'Category deleted' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

export default router;
