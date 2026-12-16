import FareRule from '../models/FareRule.js';

// @desc    Get all fare rules
// @route   GET /api/fare-rules
// @access  Private
export const getFareRules = async (req, res, next) => {
  try {
    const rules = await FareRule.find().sort({ baseFare: 1 });
    res.json({
      success: true,
      message: 'Fare rules retrieved successfully',
      data: rules
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or update fare rule for a vehicle category (Admin)
// @route   PUT /api/fare-rules/:vehicleType
// @access  Private/Admin
export const upsertFareRule = async (req, res, next) => {
  try {
    const { vehicleType } = req.params;
    if (!['bike', 'auto', 'cab'].includes(vehicleType)) {
      res.status(400);
      throw new Error('Invalid vehicle type');
    }

    const { baseFare, perKmRate, perMinuteRate, minimumFare, surgeMultiplier, isActive } = req.body;

    const rule = await FareRule.findOneAndUpdate(
      { vehicleType },
      {
        vehicleType,
        baseFare: Number(baseFare),
        perKmRate: Number(perKmRate),
        perMinuteRate: perMinuteRate !== undefined ? Number(perMinuteRate) : 1,
        minimumFare: Number(minimumFare),
        surgeMultiplier: surgeMultiplier !== undefined ? Number(surgeMultiplier) : 1,
        isActive: isActive !== undefined ? Boolean(isActive) : true
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.json({
      success: true,
      message: `Fare rule for ${vehicleType} saved`,
      data: rule
    });
  } catch (error) {
    next(error);
  }
};
