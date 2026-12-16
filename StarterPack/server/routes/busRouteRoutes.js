import express from 'express';
import {
  getBusRoutes,
  createBusRoute,
  updateBusRoute,
  deleteBusRoute
} from '../controllers/busRouteController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getBusRoutes);
router.post('/', protect, authorize('bus_operator', 'admin'), createBusRoute);
router.put('/:id', protect, authorize('bus_operator', 'admin'), updateBusRoute);
router.delete('/:id', protect, authorize('bus_operator', 'admin'), deleteBusRoute);

export default router;
