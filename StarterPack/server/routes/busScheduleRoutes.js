import express from 'express';
import {
  getBusSchedules,
  getBusScheduleById,
  createBusSchedule,
  updateBusSchedule,
  deleteBusSchedule
} from '../controllers/busScheduleController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getBusSchedules);
router.get('/:id', protect, getBusScheduleById);
router.post('/', protect, authorize('bus_operator', 'admin'), createBusSchedule);
router.put('/:id', protect, authorize('bus_operator', 'admin'), updateBusSchedule);
router.delete('/:id', protect, authorize('bus_operator', 'admin'), deleteBusSchedule);

export default router;
