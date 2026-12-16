import BusBooking from '../models/BusBooking.js';
import BusSchedule from '../models/BusSchedule.js';
import { applyPromotionDiscount, getPaginationParams } from '../utils/fareUtils.js';
import { sendNotification } from '../utils/notificationUtils.js';

// @desc    Get bus bookings scoped by role (rider own, operator own schedules, admin all)
// @route   GET /api/bus-bookings
// @access  Private
export const getBusBookings = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status } = req.query;

    const filter = {};
    if (req.user.role === 'user') {
      filter.rider = req.user._id;
    } else if (req.user.role === 'bus_operator') {
      const operatorSchedules = await BusSchedule.find({ operator: req.user._id }).select('_id');
      filter.schedule = { $in: operatorSchedules.map((s) => s._id) };
    }
    if (status) filter.status = status;

    const [items, total] = await Promise.all([
      BusBooking.find(filter)
        .populate('rider', 'name email phone')
        .populate({
          path: 'schedule',
          populate: [
            { path: 'bus', select: 'busName busNumber busType' },
            { path: 'route', select: 'routeName origin destination estimatedDuration' }
          ]
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      BusBooking.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Bus bookings retrieved successfully',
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

// @desc    Reserve specific seats on a bus schedule atomically (prevents double-booking)
// @route   POST /api/bus-bookings
// @access  Private/User
export const createBusBooking = async (req, res, next) => {
  try {
    const { scheduleId, seats, passengerNames, promoCode } = req.body;

    if (!scheduleId || !Array.isArray(seats) || seats.length === 0) {
      res.status(400);
      throw new Error('Schedule ID and at least one seat are required');
    }

    const uniqueSeats = [...new Set(seats.map((s) => String(s).trim().toUpperCase()))];
    const schedule = await BusSchedule.findById(scheduleId).populate('bus route');

    if (!schedule) {
      res.status(404);
      throw new Error('Bus schedule not found');
    }

    if (!['scheduled', 'boarding'].includes(schedule.status)) {
      res.status(400);
      throw new Error('This bus schedule is no longer open for booking');
    }

    const totalSeats = schedule.bus?.totalSeats || 40;
    const validSeatNumbers = new Set(
      Array.from({ length: totalSeats }, (_, idx) => `S${idx + 1}`)
    );
    const hasInvalidSeat = uniqueSeats.some((s) => !validSeatNumbers.has(s));
    if (hasInvalidSeat) {
      res.status(400);
      throw new Error(`Invalid seat selection. Valid seats are S1 through S${totalSeats}`);
    }

    const totalFare = uniqueSeats.length * schedule.farePerSeat;
    const { discountAmount, appliedPromo } = await applyPromotionDiscount(
      promoCode,
      totalFare,
      'bus'
    );
    const finalFare = Math.max(0, totalFare - discountAmount);

    // Atomic check-and-lock so two riders cannot book the same seat simultaneously
    const lockedSchedule = await BusSchedule.findOneAndUpdate(
      {
        _id: scheduleId,
        status: { $in: ['scheduled', 'boarding'] },
        bookedSeats: { $nin: uniqueSeats }
      },
      { $addToSet: { bookedSeats: { $each: uniqueSeats } } },
      { new: true }
    );

    if (!lockedSchedule) {
      res.status(409);
      throw new Error('One or more selected seats have already been booked');
    }

    let booking;
    try {
      booking = await BusBooking.create({
        rider: req.user._id,
        schedule: scheduleId,
        seats: uniqueSeats,
        passengerNames: Array.isArray(passengerNames) ? passengerNames : [],
        totalFare,
        discountAmount,
        finalFare,
        promoCode: appliedPromo
      });
    } catch (createErr) {
      // Roll back locked seats if booking creation fails
      await BusSchedule.findByIdAndUpdate(scheduleId, {
        $pull: { bookedSeats: { $in: uniqueSeats } }
      });
      throw createErr;
    }

    await sendNotification({
      userId: req.user._id,
      title: 'Bus Ticket Reserved',
      message: `Seats ${uniqueSeats.join(', ')} reserved on ${schedule.route.origin} → ${schedule.route.destination} (${booking.bookingCode}).`,
      type: 'bus',
      relatedId: booking._id
    });

    const populated = await BusBooking.findById(booking._id)
      .populate('rider', 'name email phone')
      .populate({
        path: 'schedule',
        populate: [
          { path: 'bus', select: 'busName busNumber busType' },
          { path: 'route', select: 'routeName origin destination estimatedDuration' }
        ]
      });

    res.status(201).json({
      success: true,
      message: 'Bus seats booked successfully',
      data: populated
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// @desc    Cancel a bus ticket booking and release its seats back to the schedule
// @route   PATCH /api/bus-bookings/:id/cancel
// @access  Private/User(owner),Admin
export const cancelBusBooking = async (req, res, next) => {
  try {
    const booking = await BusBooking.findById(req.params.id);
    if (!booking) {
      res.status(404);
      throw new Error('Bus booking not found');
    }

    if (req.user.role !== 'admin' && String(booking.rider) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to cancel this booking');
    }

    if (booking.status === 'cancelled') {
      res.status(400);
      throw new Error('Booking is already cancelled');
    }

    booking.status = 'cancelled';
    await booking.save();

    await BusSchedule.findByIdAndUpdate(booking.schedule, {
      $pull: { bookedSeats: { $in: booking.seats } }
    });

    await sendNotification({
      userId: booking.rider,
      title: 'Bus Ticket Cancelled',
      message: `Booking ${booking.bookingCode} (Seats: ${booking.seats.join(', ')}) has been cancelled.`,
      type: 'bus',
      relatedId: booking._id
    });

    res.json({
      success: true,
      message: 'Bus ticket cancelled and seats released',
      data: booking
    });
  } catch (error) {
    next(error);
  }
};
