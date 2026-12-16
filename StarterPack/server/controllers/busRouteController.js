import BusRoute from '../models/BusRoute.js';
import BusSchedule from '../models/BusSchedule.js';
import { getPaginationParams } from '../utils/fareUtils.js';

// @desc    Get paginated bus routes
// @route   GET /api/bus-routes
// @access  Private
export const getBusRoutes = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, origin, destination } = req.query;

    const filter = {};
    if (req.user.role === 'bus_operator') {
      filter.operator = req.user._id;
    }
    if (origin) filter.origin = { $regex: origin, $options: 'i' };
    if (destination) filter.destination = { $regex: destination, $options: 'i' };
    if (search) {
      filter.$or = [
        { routeName: { $regex: search, $options: 'i' } },
        { origin: { $regex: search, $options: 'i' } },
        { destination: { $regex: search, $options: 'i' } }
      ];
    }

    const [items, total] = await Promise.all([
      BusRoute.find(filter)
        .populate('operator', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      BusRoute.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Bus routes retrieved successfully',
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

// @desc    Create a new bus route
// @route   POST /api/bus-routes
// @access  Private/BusOperator,Admin
export const createBusRoute = async (req, res, next) => {
  try {
    const { routeName, origin, destination, stops, distanceKm, estimatedDuration } = req.body;
    if (!routeName || !origin || !destination || !distanceKm || !estimatedDuration) {
      res.status(400);
      throw new Error('Route name, origin, destination, distance, and duration are required');
    }

    const route = await BusRoute.create({
      operator: req.user._id,
      routeName,
      origin,
      destination,
      stops: Array.isArray(stops)
        ? stops
        : typeof stops === 'string' && stops.trim()
        ? stops.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      distanceKm: Number(distanceKm),
      estimatedDuration
    });

    res.status(201).json({
      success: true,
      message: 'Bus route created successfully',
      data: route
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a bus route
// @route   PUT /api/bus-routes/:id
// @access  Private/BusOperator(owner),Admin
export const updateBusRoute = async (req, res, next) => {
  try {
    const route = await BusRoute.findById(req.params.id);
    if (!route) {
      res.status(404);
      throw new Error('Bus route not found');
    }

    if (req.user.role !== 'admin' && String(route.operator) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to edit this route');
    }

    const { routeName, origin, destination, stops, distanceKm, estimatedDuration, isActive } = req.body;
    if (routeName !== undefined) route.routeName = routeName;
    if (origin !== undefined) route.origin = origin;
    if (destination !== undefined) route.destination = destination;
    if (stops !== undefined) {
      route.stops = Array.isArray(stops)
        ? stops
        : String(stops).split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (distanceKm !== undefined) route.distanceKm = Number(distanceKm);
    if (estimatedDuration !== undefined) route.estimatedDuration = estimatedDuration;
    if (typeof isActive === 'boolean') route.isActive = isActive;

    const updated = await route.save();
    res.json({
      success: true,
      message: 'Bus route updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a bus route
// @route   DELETE /api/bus-routes/:id
// @access  Private/BusOperator(owner),Admin
export const deleteBusRoute = async (req, res, next) => {
  try {
    const route = await BusRoute.findById(req.params.id);
    if (!route) {
      res.status(404);
      throw new Error('Bus route not found');
    }

    if (req.user.role !== 'admin' && String(route.operator) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to delete this route');
    }

    const hasSchedules = await BusSchedule.exists({ route: route._id });
    if (hasSchedules) {
      res.status(400);
      throw new Error('Cannot delete a route that has existing schedules');
    }

    await route.deleteOne();
    res.json({
      success: true,
      message: 'Bus route deleted successfully',
      data: { _id: req.params.id }
    });
  } catch (error) {
    next(error);
  }
};
