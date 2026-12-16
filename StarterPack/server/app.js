import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import driverRoutes from './routes/driverRoutes.js';
import fareRuleRoutes from './routes/fareRuleRoutes.js';
import rideRoutes from './routes/rideRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import busRoutes from './routes/busRoutes.js';
import busRouteRoutes from './routes/busRouteRoutes.js';
import busScheduleRoutes from './routes/busScheduleRoutes.js';
import busBookingRoutes from './routes/busBookingRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import promotionRoutes from './routes/promotionRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import safetyAlertRoutes from './routes/safetyAlertRoutes.js';

import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// Resolve paths for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Standard Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded driver licence documents statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Welcome API Route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to the RideNow Smart Mobility & Bus Reservation API!'
  });
});

// Mount MVC Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/fare-rules', fareRuleRoutes);
app.use('/api/rides', rideRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/buses', busRoutes);
app.use('/api/bus-routes', busRouteRoutes);
app.use('/api/bus-schedules', busScheduleRoutes);
app.use('/api/bus-bookings', busBookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/safety-alerts', safetyAlertRoutes);

// Error Handling Middlewares (must stay LAST)
app.use(notFound);
app.use(errorHandler);

export default app;
