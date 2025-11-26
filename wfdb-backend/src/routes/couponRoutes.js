import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import Coupon from '../models/Coupon.js';
import { Sequelize } from 'sequelize';

const router = Router();
const uuidRegex = /^[0-9a-fA-F-]{36}$/;

const handleValidation = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
};

// Normalize code
const normalizeCode = (code) => String(code).trim().toUpperCase();

// Format expiry string to SQL friendly format
const formatExpiry = (raw) => {
  // Accept "YYYY-MM-DDTHH:mm:ss" or "YYYY-MM-DD HH:mm:ss"
  let str = raw.replace('T', ' ').replace('Z','');
  if (!/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const err = new Error('Expiry must be valid date string');
    err.status = 400;
    throw err;
  }
  return str;
};

// CREATE coupon
router.post('/',
  [
    body('code').notEmpty(),
    body('discount').isFloat({ gt: 0, lt: 100 }),
    body('expiry').notEmpty(),
    body('isActive').optional().isBoolean()
  ],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const code = normalizeCode(req.body.code);
      const discount = Number(req.body.discount);
      const expiry = formatExpiry(req.body.expiry);
      const isActive = req.body.isActive !== undefined ? req.body.isActive : true;

      const existing = await Coupon.findOne({ where: { code } });
      if (existing) return res.status(400).json({ error: 'Coupon code already exists' });

      // ✅ Save expiry as literal string (no timezone conversion)
      const coupon = await Coupon.create({
        code,
        discount,
        expiry: Sequelize.literal(`'${expiry}'`),
        isActive
      });

      res.status(201).json({ message: 'Coupon created', coupon });
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  }
);

// GET all coupons
router.get('/', async (_req, res) => {
  try {
    const coupons = await Coupon.findAll();
    res.json(coupons);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// APPLY coupon
router.post('/apply',
  [body('code').notEmpty()],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const code = normalizeCode(req.body.code);
      const coupon = await Coupon.findOne({ where: { code, isActive: true } });
      if (!coupon) return res.status(404).json({ error: 'Coupon not found or inactive' });

      if (new Date(coupon.expiry) < new Date()) {
        return res.status(400).json({ error: 'Coupon has expired' });
      }

      res.json({ message: 'Coupon applied', discount: Number(coupon.discount) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// UPDATE coupon
router.put('/:id',
  [
    param('id').matches(uuidRegex),
    body('code').optional().notEmpty(),
    body('discount').optional().isFloat({ gt: 0, lt: 100 }),
    body('expiry').optional().notEmpty(),
    body('isActive').optional().isBoolean()
  ],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const coupon = await Coupon.findByPk(req.params.id);
      if (!coupon) return res.status(404).json({ error: 'Coupon not found' });

      const payload = {};
      if (req.body.code !== undefined) payload.code = normalizeCode(req.body.code);
      if (req.body.discount !== undefined) payload.discount = Number(req.body.discount);
      if (req.body.expiry !== undefined) {
        const expiry = formatExpiry(req.body.expiry);
        payload.expiry = Sequelize.literal(`'${expiry}'`);
      }
      if (req.body.isActive !== undefined) payload.isActive = req.body.isActive;

      await coupon.update(payload);
      res.json({ message: 'Coupon updated', coupon });
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  }
);

// DELETE coupon
router.delete('/:id',
  [param('id').matches(uuidRegex)],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const coupon = await Coupon.findByPk(req.params.id);
      if (!coupon) return res.status(404).json({ error: 'Coupon not found' });

      await coupon.destroy();
      res.json({ message: 'Coupon deleted' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

export default router;
