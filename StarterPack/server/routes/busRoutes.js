import express from 'express';
import { getBuses, createBus, updateBus, deleteBus } from '../controllers/busController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getBuses);
router.post('/', protect, authorize('bus_operator', 'admin'), createBus);
router.put('/:id', protect, authorize('bus_operator', 'admin'), updateBus);
router.delete('/:id', protect, authorize('bus_operator', 'admin'), deleteBus);

export default router;
