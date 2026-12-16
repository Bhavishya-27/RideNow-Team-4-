import SafetyAlert from '../models/SafetyAlert.js';
import User from '../models/User.js';
import { getPaginationParams } from '../utils/fareUtils.js';
import { sendNotification } from '../utils/notificationUtils.js';

// @desc    Get safety alerts (users see own, admin sees all)
// @route   GET /api/safety-alerts
// @access  Private
export const getSafetyAlerts = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { status } = req.query;

    const filter = {};
    if (req.user.role !== 'admin') {
      filter.reportedBy = req.user._id;
    }
    if (status) filter.status = status;

    const [items, total] = await Promise.all([
      SafetyAlert.find(filter)
        .populate('reportedBy', 'name email phone role emergencyContact')
        .populate('ride', 'pickup destination vehicleType status')
        .populate('resolvedBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      SafetyAlert.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Safety alerts retrieved successfully',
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

// @desc    Trigger an SOS / safety report
// @route   POST /api/safety-alerts
// @access  Private
export const createSafetyAlert = async (req, res, next) => {
  try {
    const { rideId, busBookingId, alertType, location, description } = req.body;
    if (!description || !description.trim()) {
      res.status(400);
      throw new Error('Description of the safety incident is required');
    }

    const alert = await SafetyAlert.create({
      reportedBy: req.user._id,
      ride: rideId || null,
      busBooking: busBookingId || null,
      alertType: alertType || 'sos',
      location: location || '',
      description: description.trim()
    });

    // Notify all active admins immediately
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        sendNotification({
          userId: admin._id,
          title: `Safety Alert (${(alertType || 'sos').toUpperCase()})`,
          message: `${req.user.name} triggered a safety alert: ${description.trim().slice(0, 100)}`,
          type: 'safety',
          relatedId: alert._id
        })
      )
    );

    const populated = await SafetyAlert.findById(alert._id).populate(
      'reportedBy',
      'name email phone role'
    );

    res.status(201).json({
      success: true,
      message: 'Safety alert submitted. Admin team has been notified.',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update safety alert status & admin resolution notes (Admin)
// @route   PATCH /api/safety-alerts/:id
// @access  Private/Admin
export const updateSafetyAlert = async (req, res, next) => {
  try {
    const { status, adminNotes } = req.body;
    const alert = await SafetyAlert.findById(req.params.id);
    if (!alert) {
      res.status(404);
      throw new Error('Safety alert not found');
    }

    if (status) {
      if (!['open', 'investigating', 'resolved'].includes(status)) {
        res.status(400);
        throw new Error('Invalid status');
      }
      alert.status = status;
      if (status === 'resolved') {
        alert.resolvedBy = req.user._id;
      }
    }
    if (adminNotes !== undefined) {
      alert.adminNotes = adminNotes;
    }

    await alert.save();

    await sendNotification({
      userId: alert.reportedBy,
      title: 'Safety Alert Updated',
      message: `Your safety alert status is now "${alert.status}". ${alert.adminNotes || ''}`,
      type: 'safety',
      relatedId: alert._id
    });

    const populated = await SafetyAlert.findById(alert._id)
      .populate('reportedBy', 'name email phone role')
      .populate('resolvedBy', 'name');

    res.json({
      success: true,
      message: 'Safety alert updated successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};
