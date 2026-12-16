import express from 'express';
import {
  estimateRideFare,
  createRide,
  getRides,
  getAvailableRides,
  getRideById,
  acceptRide,
  rejectRide,
  updateRideStatus,
  rateRide
} from '../controllers/rideController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/estimate', protect, estimateRideFare);
router.get('/available', protect, authorize('driver'), getAvailableRides);
router.get('/', protect, getRides);
router.post('/', protect, authorize('user'), createRide);
router.get('/:id', protect, getRideById);
router.patch('/:id/accept', protect, authorize('driver'), acceptRide);
router.patch('/:id/reject', protect, authorize('driver'), rejectRide);
router.patch('/:id/status', protect, updateRideStatus);
router.patch('/:id/rate', protect, authorize('user'), rateRide);

export default router;
