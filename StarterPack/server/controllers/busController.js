import Bus from '../models/Bus.js';
import BusSchedule from '../models/BusSchedule.js';
import { getPaginationParams } from '../utils/fareUtils.js';

// @desc    Get paginated buses (Bus Operator sees own buses; Admin/others see active or all)
// @route   GET /api/buses
// @access  Private
export const getBuses = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, busType } = req.query;

    const filter = {};
    if (req.user.role === 'bus_operator') {
      filter.operator = req.user._id;
    }
    if (busType) filter.busType = busType;
    if (search) {
      filter.$or = [
        { busName: { $regex: search, $options: 'i' } },
        { busNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const [items, total] = await Promise.all([
      Bus.find(filter)
        .populate('operator', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Bus.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Buses retrieved successfully',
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

// @desc    Create a new bus
// @route   POST /api/buses
// @access  Private/BusOperator,Admin
export const createBus = async (req, res, next) => {
  try {
    const { busName, busNumber, busType, totalSeats, amenities } = req.body;
    if (!busName || !busNumber || !busType) {
      res.status(400);
      throw new Error('Bus name, bus number, and bus type are required');
    }

    const bus = await Bus.create({
      operator: req.user._id,
      busName,
      busNumber,
      busType,
      totalSeats: Number(totalSeats) || 40,
      amenities: Array.isArray(amenities)
        ? amenities
        : typeof amenities === 'string' && amenities.trim()
        ? amenities.split(',').map((a) => a.trim()).filter(Boolean)
        : ['AC', 'Charging Point']
    });

    res.status(201).json({
      success: true,
      message: 'Bus added successfully',
      data: bus
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update bus details
// @route   PUT /api/buses/:id
// @access  Private/BusOperator(owner),Admin
export const updateBus = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) {
      res.status(404);
      throw new Error('Bus not found');
    }

    if (req.user.role !== 'admin' && String(bus.operator) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to edit this bus');
    }

    const { busName, busNumber, busType, totalSeats, amenities, isActive } = req.body;
    if (busName !== undefined) bus.busName = busName;
    if (busNumber !== undefined) bus.busNumber = busNumber;
    if (busType !== undefined) bus.busType = busType;
    if (totalSeats !== undefined) bus.totalSeats = Number(totalSeats);
    if (amenities !== undefined) {
      bus.amenities = Array.isArray(amenities)
        ? amenities
        : String(amenities).split(',').map((a) => a.trim()).filter(Boolean);
    }
    if (typeof isActive === 'boolean') bus.isActive = isActive;

    const updated = await bus.save();
    res.json({
      success: true,
      message: 'Bus updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a bus
// @route   DELETE /api/buses/:id
// @access  Private/BusOperator(owner),Admin
export const deleteBus = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.params.id);
    if (!bus) {
      res.status(404);
      throw new Error('Bus not found');
    }

    if (req.user.role !== 'admin' && String(bus.operator) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to delete this bus');
    }

    const hasSchedules = await BusSchedule.exists({ bus: bus._id });
    if (hasSchedules) {
      res.status(400);
      throw new Error('Cannot delete a bus that is assigned to existing schedules');
    }

    await bus.deleteOne();
    res.json({
      success: true,
      message: 'Bus deleted successfully',
      data: { _id: req.params.id }
    });
  } catch (error) {
    next(error);
  }
};
