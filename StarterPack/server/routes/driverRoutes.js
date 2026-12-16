import express from 'express';
import {
  getMyDriverProfile,
  upsertDriverProfile,
  toggleAvailability,
  getDrivers,
  updateDriverApproval
} from '../controllers/driverController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadDocument } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/me', protect, authorize('driver'), getMyDriverProfile);
router.post(
  '/profile',
  protect,
  authorize('driver'),
  uploadDocument.single('licenseDocument'),
  upsertDriverProfile
);
router.patch('/availability', protect, authorize('driver'), toggleAvailability);

router.get('/', protect, authorize('admin'), getDrivers);
router.patch('/:id/approval', protect, authorize('admin'), updateDriverApproval);

export default router;
