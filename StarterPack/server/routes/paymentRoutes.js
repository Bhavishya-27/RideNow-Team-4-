import express from 'express';
import { getPayments, createPayment, getPaymentInvoice } from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getPayments);
router.post('/', protect, createPayment);
router.get('/:id/invoice', protect, getPaymentInvoice);

export default router;
