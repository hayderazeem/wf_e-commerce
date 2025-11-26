import { Router } from 'express';
import { signup, login } from '../controllers/authController.js';
import { body } from 'express-validator';

const router = Router();

// Strong password regex
const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;


// Signup validation
router.post(
  '/signup',
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
     body('password')
      .matches(strongPasswordRegex)
      .withMessage('Password must be at least 8 chars, include upper, lower, number, and symbol'),
    body('role').optional().isIn(['user', 'admin', 'vendor']).withMessage('Role must be user/admin/vendor')
  ],
  signup
);

// Login validation
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  login
);

export default router;