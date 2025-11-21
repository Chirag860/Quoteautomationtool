import { Router } from 'express';
import {
    register,
    login,
    refreshToken,
    getCurrentUser,
    logout,
    registerValidation,
    loginValidation,
} from '../controllers/authController';
import { verifyToken } from '../middleware/authMiddleware';
import { authRateLimiter } from '../middleware/securityMiddleware';
import { handleValidationErrors } from '../middleware/securityMiddleware';

const router = Router();

// Public routes
router.post('/register', authRateLimiter, registerValidation, handleValidationErrors, register);
router.post('/login', authRateLimiter, loginValidation, handleValidationErrors, login);
router.post('/refresh', refreshToken);

// Protected routes
router.get('/me', verifyToken, getCurrentUser);
router.post('/logout', verifyToken, logout);

export default router;
