import express from 'express';
import {
  getBusBookings,
  createBusBooking,
  cancelBusBooking
} from '../controllers/busBookingController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getBusBookings);
router.post('/', protect, authorize('user'), createBusBooking);
router.patch('/:id/cancel', protect, authorize('user', 'admin'), cancelBusBooking);

export default router;
