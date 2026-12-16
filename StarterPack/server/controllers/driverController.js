import DriverProfile from '../models/DriverProfile.js';
import Ride from '../models/Ride.js';
import { getPaginationParams } from '../utils/fareUtils.js';
import { sendNotification } from '../utils/notificationUtils.js';

// @desc    Get logged-in driver's onboarding & vehicle profile + earnings summary
// @route   GET /api/drivers/me
// @access  Private/Driver
export const getMyDriverProfile = async (req, res, next) => {
  try {
    const profile = await DriverProfile.findOne({ user: req.user._id }).populate(
      'user',
      'name email phone role'
    );

    const completedTrips = await Ride.countDocuments({
      driver: req.user._id,
      status: 'completed'
    });

    res.json({
      success: true,
      message: profile ? 'Driver profile retrieved' : 'Driver profile not submitted yet',
      data: profile ? { ...profile.toObject(), completedTrips } : null
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or update driver's licence & vehicle profile (with optional licence file upload)
// @route   POST /api/drivers/profile
// @access  Private/Driver
export const upsertDriverProfile = async (req, res, next) => {
  try {
    const {
      licenseNumber,
      licenseExpiry,
      vehicleType,
      vehicleModel,
      vehicleNumber,
      vehicleColor,
      currentAddress
    } = req.body;

    if (!licenseNumber || !licenseExpiry || !vehicleType || !vehicleModel || !vehicleNumber) {
      res.status(400);
      throw new Error('Licence details and vehicle details are required');
    }

    let profile = await DriverProfile.findOne({ user: req.user._id });
    const uploadedPath = req.file ? `/uploads/${req.file.filename}` : undefined;

    if (profile) {
      profile.licenseNumber = licenseNumber;
      profile.licenseExpiry = licenseExpiry;
      profile.vehicleType = vehicleType;
      profile.vehicleModel = vehicleModel;
      profile.vehicleNumber = vehicleNumber;
      if (vehicleColor) profile.vehicleColor = vehicleColor;
      if (uploadedPath) profile.licenseDocument = uploadedPath;
      if (currentAddress) {
        profile.currentLocation = { ...profile.currentLocation, address: currentAddress };
      }
      // If a rejected driver resubmits details, move back to pending review
      if (profile.approvalStatus === 'rejected') {
        profile.approvalStatus = 'pending';
        profile.rejectionReason = '';
      }
      await profile.save();
    } else {
      profile = await DriverProfile.create({
        user: req.user._id,
        licenseNumber,
        licenseExpiry,
        licenseDocument: uploadedPath || '',
        vehicleType,
        vehicleModel,
        vehicleNumber,
        vehicleColor: vehicleColor || 'Silver',
        currentLocation: {
          address: currentAddress || 'City Center',
          lat: 12.9716,
          lng: 77.5946
        }
      });
    }

    res.status(201).json({
      success: true,
      message: 'Driver details saved and submitted for admin verification',
      data: profile
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle driver availability (online/offline) — requires admin approval
// @route   PATCH /api/drivers/availability
// @access  Private/Driver
export const toggleAvailability = async (req, res, next) => {
  try {
    const profile = await DriverProfile.findOne({ user: req.user._id });
    if (!profile) {
      res.status(404);
      throw new Error('Please submit your driver & vehicle details first');
    }

    if (profile.approvalStatus !== 'approved') {
      res.status(403);
      throw new Error('Your driver account must be approved by an admin before going online');
    }

    profile.isAvailable =
      typeof req.body.isAvailable === 'boolean' ? req.body.isAvailable : !profile.isAvailable;

    if (req.body.address) {
      profile.currentLocation = {
        ...profile.currentLocation,
        address: req.body.address
      };
    }

    await profile.save();

    res.json({
      success: true,
      message: `You are now ${profile.isAvailable ? 'Online & Available' : 'Offline'}`,
      data: profile
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List all drivers with filtering & pagination (Admin)
// @route   GET /api/drivers
// @access  Private/Admin
export const getDrivers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { approvalStatus, vehicleType, search } = req.query;

    const filter = {};
    if (approvalStatus) filter.approvalStatus = approvalStatus;
    if (vehicleType) filter.vehicleType = vehicleType;
    if (search) {
      filter.$or = [
        { licenseNumber: { $regex: search, $options: 'i' } },
        { vehicleModel: { $regex: search, $options: 'i' } },
        { vehicleNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const [items, total] = await Promise.all([
      DriverProfile.find(filter)
        .populate('user', 'name email phone isActive')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      DriverProfile.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Drivers retrieved successfully',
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

// @desc    Approve or reject a driver profile (Admin)
// @route   PATCH /api/drivers/:id/approval
// @access  Private/Admin
export const updateDriverApproval = async (req, res, next) => {
  try {
    const { approvalStatus, rejectionReason } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(approvalStatus)) {
      res.status(400);
      throw new Error('Invalid approval status');
    }

    const profile = await DriverProfile.findById(req.params.id).populate('user', 'name email');
    if (!profile) {
      res.status(404);
      throw new Error('Driver profile not found');
    }

    profile.approvalStatus = approvalStatus;
    profile.rejectionReason = approvalStatus === 'rejected' ? (rejectionReason || 'Documents did not verify') : '';
    if (approvalStatus !== 'approved') {
      profile.isAvailable = false;
    }

    await profile.save();

    await sendNotification({
      userId: profile.user._id,
      title: `Driver Application ${approvalStatus.toUpperCase()}`,
      message:
        approvalStatus === 'approved'
          ? 'Congratulations! Your driver profile is approved. You can now go online and accept rides.'
          : `Your driver profile status is now ${approvalStatus}. ${profile.rejectionReason}`,
      type: 'system',
      relatedId: profile._id
    });

    res.json({
      success: true,
      message: `Driver ${approvalStatus} successfully`,
      data: profile
    });
  } catch (error) {
    next(error);
  }
};
