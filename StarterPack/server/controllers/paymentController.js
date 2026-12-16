import Payment from '../models/Payment.js';
import Ride from '../models/Ride.js';
import BusBooking from '../models/BusBooking.js';
import { getPaginationParams } from '../utils/fareUtils.js';
import { sendNotification } from '../utils/notificationUtils.js';

// @desc    Get payment history (rider sees own, admin sees all)
// @route   GET /api/payments
// @access  Private
export const getPayments = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { bookingType, search } = req.query;

    const filter = {};
    if (req.user.role !== 'admin') {
      filter.user = req.user._id;
    }
    if (bookingType) filter.bookingType = bookingType;
    if (search) {
      filter.$or = [
        { transactionId: { $regex: search, $options: 'i' } },
        { invoiceNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const [items, total] = await Promise.all([
      Payment.find(filter)
        .populate('user', 'name email phone')
        .populate('ride', 'pickup destination vehicleType fare distanceKm status')
        .populate({
          path: 'busBooking',
          select: 'bookingCode seats finalFare status',
          populate: {
            path: 'schedule',
            populate: [
              { path: 'bus', select: 'busName busNumber' },
              { path: 'route', select: 'origin destination' }
            ]
          }
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Payment.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Payments retrieved successfully',
      data: {
        items,
        total,
        page,
        pages: Math.ceil(total / limit) || 1
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mock payment processor: marks ride or bus booking as paid & issues invoice
// @route   POST /api/payments
// @access  Private
export const createPayment = async (req, res, next) => {
  try {
    const { bookingType, bookingId, method } = req.body;
    if (!['ride', 'bus'].includes(bookingType) || !bookingId) {
      res.status(400);
      throw new Error('Booking type (ride/bus) and bookingId are required');
    }

    let amount = 0;
    let targetDoc = null;

    if (bookingType === 'ride') {
      targetDoc = await Ride.findById(bookingId);
      if (!targetDoc) {
        res.status(404);
        throw new Error('Ride booking not found');
      }
      if (String(targetDoc.rider) !== String(req.user._id) && req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to pay for this ride');
      }
      if (targetDoc.status === 'cancelled') {
        res.status(400);
        throw new Error('Cannot pay for a cancelled ride');
      }
      if (targetDoc.paymentStatus === 'paid') {
        res.status(400);
        throw new Error('This ride is already paid');
      }
      amount = targetDoc.fare;
      targetDoc.paymentStatus = 'paid';
      await targetDoc.save();
    } else {
      targetDoc = await BusBooking.findById(bookingId);
      if (!targetDoc) {
        res.status(404);
        throw new Error('Bus booking not found');
      }
      if (String(targetDoc.rider) !== String(req.user._id) && req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to pay for this bus ticket');
      }
      if (targetDoc.status === 'cancelled') {
        res.status(400);
        throw new Error('Cannot pay for a cancelled ticket');
      }
      if (targetDoc.paymentStatus === 'paid') {
        res.status(400);
        throw new Error('This bus ticket is already paid');
      }
      amount = targetDoc.finalFare;
      targetDoc.paymentStatus = 'paid';
      await targetDoc.save();
    }

    const suffix = `${Date.now().toString().slice(-6)}${Math.floor(100 + Math.random() * 900)}`;
    const payment = await Payment.create({
      user: targetDoc.rider,
      bookingType,
      ride: bookingType === 'ride' ? targetDoc._id : null,
      busBooking: bookingType === 'bus' ? targetDoc._id : null,
      amount,
      method: method || 'upi',
      transactionId: `TXN-RN-${suffix}`,
      invoiceNumber: `INV-RN-${suffix}`,
      status: 'completed'
    });

    await sendNotification({
      userId: targetDoc.rider,
      title: 'Payment Successful',
      message: `Payment of ₹${amount} received (${payment.transactionId}). Invoice ${payment.invoiceNumber} is ready.`,
      type: 'payment',
      relatedId: payment._id
    });

    res.status(201).json({
      success: true,
      message: 'Payment completed successfully',
      data: payment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get formatted invoice data for a payment
// @route   GET /api/payments/:id/invoice
// @access  Private (owner or admin)
export const getPaymentInvoice = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('ride', 'pickup destination vehicleType distanceKm baseFare distanceFare discountAmount fare promoCode createdAt')
      .populate({
        path: 'busBooking',
        populate: {
          path: 'schedule',
          populate: [
            { path: 'bus', select: 'busName busNumber busType' },
            { path: 'route', select: 'routeName origin destination estimatedDuration' }
          ]
        }
      });

    if (!payment) {
      res.status(404);
      throw new Error('Payment record not found');
    }

    if (String(payment.user._id) !== String(req.user._id) && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to view this invoice');
    }

    res.json({
      success: true,
      message: 'Invoice retrieved successfully',
      data: payment
    });
  } catch (error) {
    next(error);
  }
};
