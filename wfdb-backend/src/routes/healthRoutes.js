import { Router } from 'express';

const router = Router();

// Simple health check
router.get('/health', (req, res) => {
  res.json({ ok: true, message: 'API is healthy' });
});

// Simple ping route
router.get('/ping', (req, res) => {
  res.json({ pong: true });
});

export default router;
