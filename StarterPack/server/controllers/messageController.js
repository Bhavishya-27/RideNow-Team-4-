import Message from '../models/Message.js';
import Ride from '../models/Ride.js';

// Verify caller belongs to the ride (rider, assigned driver, or admin)
const verifyRideParticipant = async (rideId, user) => {
  const ride = await Ride.findById(rideId);
  if (!ride) {
    throw Object.assign(new Error('Ride not found'), { statusCode: 404 });
  }
  const isRider = String(ride.rider) === String(user._id);
  const isDriver = ride.driver && String(ride.driver) === String(user._id);
  if (!isRider && !isDriver && user.role !== 'admin') {
    throw Object.assign(new Error('Not authorized to access messages for this ride'), { statusCode: 403 });
  }
  return ride;
};

// @desc    Get all messages for a ride
// @route   GET /api/messages/ride/:rideId
// @access  Private
export const getRideMessages = async (req, res, next) => {
  try {
    await verifyRideParticipant(req.params.rideId, req.user);
    const messages = await Message.find({ ride: req.params.rideId })
      .populate('sender', 'name role')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      message: 'Messages retrieved successfully',
      data: messages
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// @desc    Send a message in a ride chat
// @route   POST /api/messages/ride/:rideId
// @access  Private
export const sendRideMessage = async (req, res, next) => {
  try {
    await verifyRideParticipant(req.params.rideId, req.user);
    const { text } = req.body;
    if (!text || !text.trim()) {
      res.status(400);
      throw new Error('Message text is required');
    }

    const message = await Message.create({
      ride: req.params.rideId,
      sender: req.user._id,
      text: text.trim()
    });

    const populated = await Message.findById(message._id).populate('sender', 'name role');

    res.status(201).json({
      success: true,
      message: 'Message sent',
      data: populated
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};
