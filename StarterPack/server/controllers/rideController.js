import Ride from '../models/Ride.js';
import DriverProfile from '../models/DriverProfile.js';
import {
  calculateRideFare,
  haversineDistanceKm,
  getPaginationParams
} from '../utils/fareUtils.js';
import { sendNotification } from '../utils/notificationUtils.js';

// @desc    Estimate fare before booking a ride
// @route   POST /api/rides/estimate
// @access  Private
export const estimateRideFare = async (req, res, next) => {
  try {
    const { vehicleType, distanceKm, pickup, destination, promoCode } = req.body;

    let computedDist = Number(distanceKm);
    if ((!computedDist || Number.isNaN(computedDist)) && pickup && destination) {
      computedDist = haversineDistanceKm(pickup.lat, pickup.lng, destination.lat, destination.lng);
    }

    if (!vehicleType || !computedDist) {
      res.status(400);
      throw new Error('Vehicle type and distance (or valid coordinates) are required');
    }

    const estimate = await calculateRideFare({
      vehicleType,
      distanceKm: computedDist,
      promoCode
    });

    // Count nearby online approved drivers for this category
    const availableDriversCount = await DriverProfile.countDocuments({
      vehicleType,
      approvalStatus: 'approved',
      isAvailable: true
    });

    res.json({
      success: true,
      message: 'Fare estimated successfully',
      data: {
        vehicleType,
        distanceKm: computedDist,
        availableDriversCount,
        ...estimate
      }
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// @desc    Book a new local ride and auto-match an available approved driver if online
// @route   POST /api/rides
// @access  Private/User
export const createRide = async (req, res, next) => {
  try {
    const { vehicleType, pickup, destination, distanceKm, promoCode } = req.body;

    if (!vehicleType || !pickup?.address || !destination?.address) {
      res.status(400);
      throw new Error('Vehicle type, pickup address, and destination address are required');
    }

    let computedDist = Number(distanceKm);
    if ((!computedDist || Number.isNaN(computedDist)) && pickup && destination) {
      computedDist = haversineDistanceKm(pickup.lat, pickup.lng, destination.lat, destination.lng);
    }
    if (!computedDist || computedDist < 0.5) {
      res.status(400);
      throw new Error('Please provide a valid distance (minimum 0.5 km)');
    }

    const pricing = await calculateRideFare({
      vehicleType,
      distanceKm: computedDist,
      promoCode
    });

    // Atomic driver matching: reserve first online & approved driver of matching vehicleType
    const matchedDriverProfile = await DriverProfile.findOneAndUpdate(
      {
        vehicleType,
        approvalStatus: 'approved',
        isAvailable: true
      },
      { isAvailable: false },
      { sort: { rating: -1, updatedAt: 1 }, new: true }
    );

    let ride;
    try {
      ride = await Ride.create({
        rider: req.user._id,
        driver: matchedDriverProfile ? matchedDriverProfile.user : null,
        driverProfile: matchedDriverProfile ? matchedDriverProfile._id : null,
        vehicleType,
        pickup,
        destination,
        distanceKm: computedDist,
        estimatedDurationMin: pricing.estimatedDurationMin,
        baseFare: pricing.baseFare,
        distanceFare: pricing.distanceFare,
        discountAmount: pricing.discountAmount,
        fare: pricing.fare,
        promoCode: pricing.appliedPromo,
        status: matchedDriverProfile ? 'accepted' : 'requested'
      });
    } catch (createErr) {
      if (matchedDriverProfile) {
        await DriverProfile.findByIdAndUpdate(matchedDriverProfile._id, { isAvailable: true });
      }
      throw createErr;
    }

    if (matchedDriverProfile) {
      await sendNotification({
        userId: matchedDriverProfile.user,
        title: 'New Ride Assigned',
        message: `Ride from ${pickup.address} to ${destination.address} (₹${pricing.fare}) has been assigned to you.`,
        type: 'ride',
        relatedId: ride._id
      });
    }

    await sendNotification({
      userId: req.user._id,
      title: matchedDriverProfile ? 'Driver Matched!' : 'Ride Requested',
      message: matchedDriverProfile
        ? `A ${vehicleType} driver has been assigned. Share OTP ${ride.otp} at pickup.`
        : `Searching for nearby ${vehicleType} drivers for your trip to ${destination.address}.`,
      type: 'ride',
      relatedId: ride._id
    });

    const populated = await Ride.findById(ride._id)
      .populate('rider', 'name email phone')
      .populate('driver', 'name email phone')
      .populate('driverProfile', 'vehicleType vehicleModel vehicleNumber vehicleColor rating');

    res.status(201).json({
      success: true,
      message: matchedDriverProfile
        ? 'Ride booked and driver matched automatically'
        : 'Ride booked and waiting for an available driver',
      data: populated
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// @desc    Get rides scoped by role (rider sees own, driver sees assigned, admin sees all)
// @route   GET /api/rides
// @access  Private
export const getRides = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status, vehicleType, search } = req.query;

    const filter = {};
    if (req.user.role === 'user') {
      filter.rider = req.user._id;
    } else if (req.user.role === 'driver') {
      filter.driver = req.user._id;
    }

    if (status) filter.status = status;
    if (vehicleType) filter.vehicleType = vehicleType;
    if (search) {
      filter.$or = [
        { 'pickup.address': { $regex: search, $options: 'i' } },
        { 'destination.address': { $regex: search, $options: 'i' } }
      ];
    }

    const [items, total] = await Promise.all([
      Ride.find(filter)
        .populate('rider', 'name email phone')
        .populate('driver', 'name email phone')
        .populate('driverProfile', 'vehicleType vehicleModel vehicleNumber vehicleColor rating')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Ride.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Rides retrieved successfully',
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

// @desc    Get open ride requests matching an approved driver's vehicle category
// @route   GET /api/rides/available
// @access  Private/Driver
export const getAvailableRides = async (req, res, next) => {
  try {
    const profile = await DriverProfile.findOne({ user: req.user._id });
    if (!profile || profile.approvalStatus !== 'approved') {
      return res.json({
        success: true,
        message: 'Driver not approved yet',
        data: { items: [], total: 0, page: 1, pages: 1 }
      });
    }

    const { page, limit, skip } = getPaginationParams(req.query);
    const filter = {
      status: 'requested',
      driver: null,
      vehicleType: profile.vehicleType,
      rejectedDrivers: { $ne: req.user._id }
    };

    const [items, total] = await Promise.all([
      Ride.find(filter)
        .populate('rider', 'name phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Ride.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Available ride requests retrieved',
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

// @desc    Get single ride details
// @route   GET /api/rides/:id
// @access  Private (owner, assigned driver, or admin)
export const getRideById = async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id)
      .populate('rider', 'name email phone')
      .populate('driver', 'name email phone')
      .populate('driverProfile', 'vehicleType vehicleModel vehicleNumber vehicleColor rating');

    if (!ride) {
      res.status(404);
      throw new Error('Ride not found');
    }

    const isRider = String(ride.rider._id) === String(req.user._id);
    const isDriver = ride.driver && String(ride.driver._id) === String(req.user._id);
    if (!isRider && !isDriver && req.user.role !== 'admin') {
      res.status(403);
      throw new Error('Not authorized to view this ride');
    }

    res.json({
      success: true,
      message: 'Ride details retrieved',
      data: ride
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Driver accepts an open ride request
// @route   PATCH /api/rides/:id/accept
// @access  Private/Driver
export const acceptRide = async (req, res, next) => {
  try {
    const profile = await DriverProfile.findOne({ user: req.user._id });
    if (!profile || profile.approvalStatus !== 'approved') {
      res.status(403);
      throw new Error('Only approved drivers can accept rides');
    }

    const activeRideExists = await Ride.exists({
      driver: req.user._id,
      status: { $in: ['accepted', 'arrived', 'in_progress'] }
    });
    if (activeRideExists) {
      res.status(400);
      throw new Error('Complete your current active ride before accepting another');
    }

    const ride = await Ride.findOneAndUpdate(
      { _id: req.params.id, status: 'requested', driver: null, vehicleType: profile.vehicleType },
      { driver: req.user._id, driverProfile: profile._id, status: 'accepted' },
      { new: true }
    )
      .populate('rider', 'name email phone')
      .populate('driver', 'name email phone')
      .populate('driverProfile', 'vehicleType vehicleModel vehicleNumber vehicleColor rating');

    if (!ride) {
      res.status(400);
      throw new Error('Ride is no longer available or does not match your vehicle category');
    }

    profile.isAvailable = false;
    await profile.save();

    await sendNotification({
      userId: ride.rider._id,
      title: 'Driver Accepted Your Ride',
      message: `${req.user.name} (${profile.vehicleModel} - ${profile.vehicleNumber}) is on the way. OTP: ${ride.otp}`,
      type: 'ride',
      relatedId: ride._id
    });

    res.json({
      success: true,
      message: 'Ride accepted successfully',
      data: ride
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Driver rejects a ride request (either from queue or assigned)
// @route   PATCH /api/rides/:id/reject
// @access  Private/Driver
export const rejectRide = async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      res.status(404);
      throw new Error('Ride not found');
    }

    if (!ride.rejectedDrivers.includes(req.user._id)) {
      ride.rejectedDrivers.push(req.user._id);
    }

    // If this driver was auto-assigned, release the ride back to requested queue
    if (ride.driver && String(ride.driver) === String(req.user._id) && ride.status === 'accepted') {
      ride.driver = null;
      ride.driverProfile = null;
      ride.status = 'requested';

      await DriverProfile.findOneAndUpdate(
        { user: req.user._id },
        { isAvailable: true }
      );

      await sendNotification({
        userId: ride.rider,
        title: 'Re-matching Driver',
        message: 'Your previous driver could not take the ride. Searching for another nearby driver.',
        type: 'ride',
        relatedId: ride._id
      });
    }

    await ride.save();

    res.json({
      success: true,
      message: 'Ride request declined',
      data: ride
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update ride status (Driver progresses ride; Rider/Admin can cancel)
// @route   PATCH /api/rides/:id/status
// @access  Private
export const updateRideStatus = async (req, res, next) => {
  try {
    const { status, cancellationReason } = req.body;
    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      res.status(404);
      throw new Error('Ride not found');
    }

    const isRider = String(ride.rider) === String(req.user._id);
    const isDriver = ride.driver && String(ride.driver) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isRider && !isDriver && !isAdmin) {
      res.status(403);
      throw new Error('Not authorized to update this ride');
    }

    if (status === 'cancelled') {
      if (['completed', 'cancelled'].includes(ride.status)) {
        res.status(400);
        throw new Error(`Cannot cancel a ${ride.status} ride`);
      }
      ride.status = 'cancelled';
      ride.cancelledBy = req.user._id;
      ride.cancellationReason = cancellationReason || 'Cancelled by user';
      await ride.save();

      if (ride.driver) {
        await DriverProfile.findOneAndUpdate({ user: ride.driver }, { isAvailable: true });
        await sendNotification({
          userId: isRider ? ride.driver : ride.rider,
          title: 'Ride Cancelled',
          message: `Ride to ${ride.destination.address} was cancelled.`,
          type: 'ride',
          relatedId: ride._id
        });
      }

      return res.json({ success: true, message: 'Ride cancelled', data: ride });
    }

    // Only assigned driver or admin can advance ride progress
    if (!isDriver && !isAdmin) {
      res.status(403);
      throw new Error('Only the assigned driver can update ride progress');
    }

    const validTransitions = {
      accepted: ['arrived', 'in_progress'],
      arrived: ['in_progress'],
      in_progress: ['completed']
    };

    if (!validTransitions[ride.status]?.includes(status)) {
      res.status(400);
      throw new Error(`Invalid status transition from '${ride.status}' to '${status}'`);
    }

    ride.status = status;
    await ride.save();

    if (status === 'completed' && ride.driver) {
      await DriverProfile.findOneAndUpdate(
        { user: ride.driver },
        { isAvailable: true, $inc: { totalEarnings: ride.fare } }
      );
    }

    const labels = {
      arrived: 'Driver Has Arrived',
      in_progress: 'Trip Started',
      completed: 'Ride Completed'
    };

    await sendNotification({
      userId: ride.rider,
      title: labels[status] || 'Ride Updated',
      message:
        status === 'completed'
          ? `You arrived at ${ride.destination.address}. Total fare: ₹${ride.fare}. Please complete payment.`
          : `Your ride status is now: ${status.replace('_', ' ')}.`,
      type: 'ride',
      relatedId: ride._id
    });

    const updated = await Ride.findById(ride._id)
      .populate('rider', 'name email phone')
      .populate('driver', 'name email phone')
      .populate('driverProfile', 'vehicleType vehicleModel vehicleNumber vehicleColor rating');

    res.json({
      success: true,
      message: `Ride marked as ${status}`,
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Rate a completed ride
// @route   PATCH /api/rides/:id/rate
// @access  Private/User
export const rateRide = async (req, res, next) => {
  try {
    const { rating, feedback } = req.body;
    const numericRating = Number(rating);

    if (!numericRating || numericRating < 1 || numericRating > 5) {
      res.status(400);
      throw new Error('Rating must be between 1 and 5');
    }

    const ride = await Ride.findById(req.params.id);
    if (!ride) {
      res.status(404);
      throw new Error('Ride not found');
    }

    if (String(ride.rider) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Only the rider can rate this ride');
    }

    if (ride.status !== 'completed') {
      res.status(400);
      throw new Error('You can only rate completed rides');
    }

    ride.rating = numericRating;
    ride.feedback = feedback || '';
    await ride.save();

    if (ride.driverProfile) {
      const dp = await DriverProfile.findById(ride.driverProfile);
      if (dp) {
        const count = dp.ratingCount || 0;
        const newAvg = Number(((dp.rating * count + numericRating) / (count + 1)).toFixed(2));
        dp.rating = newAvg;
        dp.ratingCount = count + 1;
        await dp.save();
      }
    }

    res.json({
      success: true,
      message: 'Thank you for rating your ride!',
      data: ride
    });
  } catch (error) {
    next(error);
  }
};
