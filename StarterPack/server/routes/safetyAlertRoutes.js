import express from 'express';
import {
  getSafetyAlerts,
  createSafetyAlert,
  updateSafetyAlert
} from '../controllers/safetyAlertController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getSafetyAlerts);
router.post('/', protect, createSafetyAlert);
router.patch('/:id', protect, authorize('admin'), updateSafetyAlert);

export default router;
