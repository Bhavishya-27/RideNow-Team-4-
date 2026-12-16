import express from 'express';
import { getRideMessages, sendRideMessage } from '../controllers/messageController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/ride/:rideId', protect, getRideMessages);
router.post('/ride/:rideId', protect, sendRideMessage);

export default router;
