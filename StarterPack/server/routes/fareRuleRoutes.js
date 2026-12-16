import express from 'express';
import { getFareRules, upsertFareRule } from '../controllers/fareRuleController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getFareRules);
router.put('/:vehicleType', protect, authorize('admin'), upsertFareRule);

export default router;
