import { Router } from 'express';
import {
    getQuotes,
    getQuoteById,
    createQuote,
    updateQuote,
    deleteQuote,
} from '../controllers/quoteController';
import { verifyToken } from '../middleware/authMiddleware';
import {
    validateCreateQuote,
    validateQuoteListQuery,
    validateUpdateQuote,
} from '../validators/quoteValidators';

const router = Router();
router.get('/', verifyToken, validateQuoteListQuery, getQuotes);
router.get('/:id', verifyToken, getQuoteById);
router.post('/', verifyToken, validateCreateQuote, createQuote);
router.put('/:id', verifyToken, validateUpdateQuote, updateQuote);
router.delete('/:id', verifyToken, deleteQuote);

export default router;
