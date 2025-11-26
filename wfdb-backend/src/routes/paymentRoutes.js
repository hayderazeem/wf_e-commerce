import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import Payment from '../models/Payment.js';
import Order from '../models/Order.js';

const router = Router();
const uuidRegex = /^[0-9a-fA-F-]{36}$/;

const handleValidation = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
};

// CREATE payment (only for pending orders)
router.post('/',
  [
    body('orderId').matches(uuidRegex).withMessage('Invalid order ID'),
    body('method').isIn(['cash', 'credit_card', 'debit_card']).withMessage('Invalid payment method'),
    body('transactionId').optional().isString()
  ],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const { orderId, method, transactionId } = req.body;

      const order = await Order.findByPk(orderId);
      if (!order) return res.status(400).json({ error: 'Order does not exist' });

      // ✅ Only pending orders allowed
      if (order.status === 'complete') {
        return res.status(400).json({ error: 'Payment not allowed. Order already complete.' });
      }
      if (order.status === 'cancelled') {
        return res.status(400).json({ error: 'Payment not allowed. Order is cancelled.' });
      }
      if (order.status !== 'pending') {
        return res.status(400).json({ error: `Payment not allowed. Order status is ${order.status}.` });
      }

      const existing = await Payment.findOne({ where: { orderId } });
      if (existing) return res.status(400).json({ error: 'Payment already exists for this order' });

      // Cash → transactionId auto-generate
      let txnId = transactionId;
      if (method === 'cash' && !txnId) {
        txnId = `CASH-${orderId}`;
      }

      // Card → transactionId required
      if ((method === 'credit_card' || method === 'debit_card') && !txnId) {
        return res.status(400).json({ error: 'TransactionId required for card payments' });
      }

      const payment = await Payment.create({ orderId, method, transactionId: txnId });
      res.status(201).json({ message: 'Payment created', payment });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// UPDATE payment status
router.put('/:id',
  [
    param('id').matches(uuidRegex),
    body('status').isIn(['pending', 'success', 'failed']).withMessage('Invalid status'),
    body('transactionId').optional().isString()
  ],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const payment = await Payment.findByPk(req.params.id);
      if (!payment) return res.status(404).json({ error: 'Payment not found' });

      // ✅ Prevent overwriting once success/failed
      if (payment.status === 'success') {
        return res.status(400).json({ error: 'Payment already completed. Status cannot be changed.' });
      }
      if (payment.status === 'failed') {
        return res.status(400).json({ error: 'Payment already failed. Status cannot be changed.' });
      }

      // ✅ Only pending payments can be updated
      await payment.update(req.body);

      // Sync order status
      const order = await Order.findByPk(payment.orderId);
      if (order) {
        if (payment.status === 'success') {
          await order.update({ status: 'complete' });
        } else if (payment.status === 'failed') {
          await order.update({ status: 'cancelled' });
        }
      }

      res.json({ message: 'Payment updated', payment });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// GET all payments
router.get('/', async (_req, res) => {
  try {
    const payments = await Payment.findAll({ include: [{ model: Order, as: 'order' }] });
    res.json(payments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET payment by ID
router.get('/:id',
  [param('id').matches(uuidRegex)],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const payment = await Payment.findByPk(req.params.id, { include: [{ model: Order, as: 'order' }] });
      if (!payment) return res.status(404).json({ error: 'Payment not found' });
      res.json(payment);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// DELETE payment
router.delete('/:id',
  [param('id').matches(uuidRegex)],
  async (req, res) => {
    const vErr = handleValidation(req, res); if (vErr) return;
    try {
      const payment = await Payment.findByPk(req.params.id);
      if (!payment) return res.status(404).json({ error: 'Payment not found' });

      await payment.destroy();
      res.json({ message: 'Payment deleted' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

export default router;
