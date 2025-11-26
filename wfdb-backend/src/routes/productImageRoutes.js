import { Router } from 'express';
import { param, validationResult } from 'express-validator';
import fs from 'fs';
import path from 'path';
import upload from '../middleware/upload.js';
import ProductImage from '../models/ProductImage.js';
import Product from '../models/Product.js';

const router = Router();
const uuidRegex = /^[0-9a-fA-F-]{36}$/;

const handleValidation = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
};

// Helper: build filename
const buildFileName = (imageId, originalNameOrExt) => {
  const timestamp = new Date().toISOString().replace(/[-:.TZ]/g, '');
  const ext = path.extname(originalNameOrExt).toLowerCase();
  return `${imageId}_${timestamp}${ext}`;
};


// ✅ Upload images (max 5 per product)
router.post('/upload/:productId',
  [param('productId').matches(uuidRegex).withMessage('Invalid product ID')],
  upload.array('images', 5),
  async (req, res, next) => {
    try {
      const { productId } = req.params;
      const vErr = handleValidation(req, res); if (vErr) return;

      const product = await Product.findByPk(productId);
      if (!product) return res.status(400).json({ error: 'Product does not exist' });

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ error: 'No images uploaded' });
      }

      const existingCount = await ProductImage.count({ where: { productId } });
      if (existingCount + req.files.length > 5) {
        return res.status(400).json({ error: 'Maximum 5 images allowed per product. Already uploaded.' });
      }

      const savedImages = [];
      for (const file of req.files) {
        // Step 1: Create DB record (empty path initially)
        const dbImage = await ProductImage.create({ productId, imageUrl: '' });

        // Step 2: Build final filename
        const finalName = buildFileName(dbImage.id, file.originalname);
        const uploadDir = path.join('uploads', 'products', productId);
        fs.mkdirSync(uploadDir, { recursive: true });
        const finalPath = path.join(uploadDir, finalName);

        // Step 3: Save file from memory buffer
        fs.writeFileSync(finalPath, file.buffer);

        // Step 4: Update DB with final filename (not provisional)
        const finalUrl = `/uploads/products/${productId}/${finalName}`;
        await dbImage.update({ imageUrl: finalUrl });

        savedImages.push(dbImage);
      }

      res.status(201).json({ message: 'Images uploaded successfully', images: savedImages });
    } catch (err) {
      next(err);
    }
  }
);


// ✅ Get all images
router.get('/', async (_req, res, next) => {
  try {
    const images = await ProductImage.findAll({ include: [{ model: Product, as: 'product' }] });
    res.json(images);
  } catch (err) {
    next(err);
  }
});

// ✅ Get images by productId
router.get('/product/:productId',
  [param('productId').matches(uuidRegex)],
  async (req, res, next) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const images = await ProductImage.findAll({ where: { productId: req.params.productId } });
      if (images.length === 0) {
        return res.json({ message: 'No images found for this product', images: [] });
      }
      res.json(images);
    } catch (err) {
      next(err);
    }
  }
);


// ✅ Get image by id
router.get('/:id',
  [param('id').matches(uuidRegex)],
  async (req, res, next) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const image = await ProductImage.findByPk(req.params.id);
      if (!image) return res.status(404).json({ error: 'Product image not found' });
      res.json(image);
    } catch (err) {
      next(err);
    }
  }
);

// ✅ Replace/update image
router.put('/:id',
  [param('id').matches(uuidRegex)],
  upload.single('image'),
  async (req, res, next) => {
    try {
      const vErr = handleValidation(req, res); if (vErr) return;

      const image = await ProductImage.findByPk(req.params.id);
      if (!image) return res.status(404).json({ error: 'Product image not found' });
      if (!req.file) return res.status(400).json({ error: 'No image uploaded for replacement' });

      // Delete old file
      const oldPath = path.join(process.cwd(), image.imageUrl);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);

      // Save new file
      const finalName = buildFileName(image.id, req.file.originalname);
      const uploadDir = path.join('uploads', 'products', image.productId);
      fs.mkdirSync(uploadDir, { recursive: true });
      const finalPath = path.join(uploadDir, finalName);
      fs.writeFileSync(finalPath, req.file.buffer);

      const finalUrl = `/uploads/products/${image.productId}/${finalName}`;
      await image.update({ imageUrl: finalUrl });

      res.json({ message: 'Product image replaced successfully', image });
    } catch (err) {
      next(err);
    }
  }
);

// ✅ Delete image
router.delete('/:id',
  [param('id').matches(uuidRegex)],
  async (req, res, next) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const image = await ProductImage.findByPk(req.params.id);
      if (!image) return res.status(404).json({ error: 'Product image not found' });

      const filePath = path.join(process.cwd(), image.imageUrl);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

      await image.destroy();

      res.json({ message: 'Product image deleted successfully' });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
