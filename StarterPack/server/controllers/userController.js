import User from '../models/User.js';
import DriverProfile from '../models/DriverProfile.js';
import Ride from '../models/Ride.js';
import Bus from '../models/Bus.js';
import BusBooking from '../models/BusBooking.js';
import Payment from '../models/Payment.js';
import SafetyAlert from '../models/SafetyAlert.js';
import { getPaginationParams } from '../utils/fareUtils.js';

// @desc    Get paginated list of all users (Admin)
// @route   GET /api/users
// @access  Private/Admin
export const getUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, role } = req.query;

    const filter = {};
    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const [items, total] = await Promise.all([
      User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Users retrieved successfully',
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

// @desc    Activate or deactivate a user account (Admin)
// @route   PATCH /api/users/:id/status
// @access  Private/Admin
export const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (String(user._id) === String(req.user._id)) {
      res.status(400);
      throw new Error('Admin cannot deactivate their own account');
    }

    user.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get platform-wide overview stats (Admin)
// @route   GET /api/admin/overview
// @access  Private/Admin
export const getAdminOverview = async (req, res, next) => {
  try {
    const [
      totalUsers,
      pendingDrivers,
      approvedDrivers,
      totalRides,
      completedRides,
      totalBuses,
      totalBusBookings,
      openSafetyAlerts,
      revenueAgg
    ] = await Promise.all([
      User.countDocuments(),
      DriverProfile.countDocuments({ approvalStatus: 'pending' }),
      DriverProfile.countDocuments({ approvalStatus: 'approved' }),
      Ride.countDocuments(),
      Ride.countDocuments({ status: 'completed' }),
      Bus.countDocuments(),
      BusBooking.countDocuments({ status: 'confirmed' }),
      SafetyAlert.countDocuments({ status: { $ne: 'resolved' } }),
      Payment.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, totalRevenue: { $sum: '$amount' } } }
      ])
    ]);

    res.json({
      success: true,
      message: 'Admin overview retrieved successfully',
      data: {
        totalUsers,
        pendingDrivers,
        approvedDrivers,
        totalRides,
        completedRides,
        totalBuses,
        totalBusBookings,
        openSafetyAlerts,
        totalRevenue: revenueAgg[0]?.totalRevenue || 0
      }
    });
  } catch (error) {
    next(error);
  }
};
