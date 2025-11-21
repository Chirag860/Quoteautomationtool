import { Router } from 'express';
import {
    getQuotes,
    getQuoteById,
    createQuote,
    updateQuote,
    deleteQuote,
} from '../controllers/quoteController';
import { verifyToken } from '../middleware/authMiddleware';
import { body } from 'express-validator';
import { handleValidationErrors } from '../middleware/securityMiddleware';

const router = Router();

// All routes require authentication
router.use(verifyToken);

// Validation rules
const createQuoteValidation = [
    body('quoteNumber').trim().notEmpty().withMessage('Quote number is required'),
    body('clientName').trim().notEmpty().withMessage('Client name is required'),
    body('clientEmail').isEmail().withMessage('Valid client email is required'),
    body('parts').isArray({ min: 1 }).withMessage('At least one part is required'),
    body('subtotal').isNumeric().withMessage('Subtotal must be a number'),
    body('totalAmount').isNumeric().withMessage('Total amount must be a number'),
];

// Routes
router.get('/', getQuotes);
router.get('/:id', getQuoteById);
router.post('/', createQuoteValidation, handleValidationErrors, createQuote);
router.put('/:id', updateQuote);
router.delete('/:id', deleteQuote);

export default router;
