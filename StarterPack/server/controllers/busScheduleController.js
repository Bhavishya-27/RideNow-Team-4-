import BusSchedule from '../models/BusSchedule.js';
import Bus from '../models/Bus.js';
import BusRoute from '../models/BusRoute.js';
import BusBooking from '../models/BusBooking.js';
import { getPaginationParams } from '../utils/fareUtils.js';

// @desc    Search & list bus schedules (supports origin, destination, date, status filters)
// @route   GET /api/bus-schedules
// @access  Private
export const getBusSchedules = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { origin, destination, date, status } = req.query;

    const filter = {};
    if (req.user.role === 'bus_operator') {
      filter.operator = req.user._id;
    }
    if (status) {
      filter.status = status;
    }

    if (origin || destination) {
      const routeFilter = {};
      if (origin) routeFilter.origin = { $regex: origin, $options: 'i' };
      if (destination) routeFilter.destination = { $regex: destination, $options: 'i' };
      const matchingRoutes = await BusRoute.find(routeFilter).select('_id');
      filter.route = { $in: matchingRoutes.map((r) => r._id) };
    }

    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      if (!Number.isNaN(start.getTime())) {
        filter.departureTime = { $gte: start, $lte: end };
      }
    }

    const [items, total] = await Promise.all([
      BusSchedule.find(filter)
        .populate('bus', 'busName busNumber busType totalSeats amenities')
        .populate('route', 'routeName origin destination stops distanceKm estimatedDuration')
        .populate('operator', 'name')
        .sort({ departureTime: 1 })
        .skip(skip)
        .limit(limit),
      BusSchedule.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Bus schedules retrieved successfully',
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

// @desc    Get single bus schedule with seat availability
// @route   GET /api/bus-schedules/:id
// @access  Private
export const getBusScheduleById = async (req, res, next) => {
  try {
    const schedule = await BusSchedule.findById(req.params.id)
      .populate('bus', 'busName busNumber busType totalSeats amenities')
      .populate('route', 'routeName origin destination stops distanceKm estimatedDuration')
      .populate('operator', 'name email');

    if (!schedule) {
      res.status(404);
      throw new Error('Bus schedule not found');
    }

    res.json({
      success: true,
      message: 'Schedule details retrieved',
      data: schedule
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new bus schedule
// @route   POST /api/bus-schedules
// @access  Private/BusOperator,Admin
export const createBusSchedule = async (req, res, next) => {
  try {
    const { bus, route, departureTime, arrivalTime, farePerSeat } = req.body;
    if (!bus || !route || !departureTime || !arrivalTime || !farePerSeat) {
      res.status(400);
      throw new Error('Bus, route, departure time, arrival time, and fare per seat are required');
    }

    if (new Date(arrivalTime) <= new Date(departureTime)) {
      res.status(400);
      throw new Error('Arrival time must be after departure time');
    }

    const [busDoc, routeDoc] = await Promise.all([
      Bus.findById(bus),
      BusRoute.findById(route)
    ]);

    if (!busDoc || !routeDoc) {
      res.status(404);
      throw new Error('Selected bus or route not found');
    }

    if (
      req.user.role !== 'admin' &&
      (String(busDoc.operator) !== String(req.user._id) ||
        String(routeDoc.operator) !== String(req.user._id))
    ) {
      res.status(403);
      throw new Error('You can only schedule your own buses and routes');
    }

    const schedule = await BusSchedule.create({
      operator: req.user._id,
      bus,
      route,
      departureTime,
      arrivalTime,
      farePerSeat: Number(farePerSeat)
    });

    const populated = await BusSchedule.findById(schedule._id)
      .populate('bus', 'busName busNumber busType totalSeats amenities')
      .populate('route', 'routeName origin destination stops distanceKm estimatedDuration');

    res.status(201).json({
      success: true,
      message: 'Bus schedule created successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a bus schedule
// @route   PUT /api/bus-schedules/:id
// @access  Private/BusOperator(owner),Admin
export const updateBusSchedule = async (req, res, next) => {
  try {
    const schedule = await BusSchedule.findById(req.params.id);
    if (!schedule) {
      res.status(404);
      throw new Error('Bus schedule not found');
    }

    if (req.user.role !== 'admin' && String(schedule.operator) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to edit this schedule');
    }

    const { departureTime, arrivalTime, farePerSeat, status } = req.body;
    const nextDep = departureTime !== undefined ? departureTime : schedule.departureTime;
    const nextArr = arrivalTime !== undefined ? arrivalTime : schedule.arrivalTime;
    if (new Date(nextArr) <= new Date(nextDep)) {
      res.status(400);
      throw new Error('Arrival time must be after departure time');
    }
    if (departureTime !== undefined) schedule.departureTime = departureTime;
    if (arrivalTime !== undefined) schedule.arrivalTime = arrivalTime;
    if (farePerSeat !== undefined) schedule.farePerSeat = Number(farePerSeat);
    if (status !== undefined) schedule.status = status;

    await schedule.save();

    const populated = await BusSchedule.findById(schedule._id)
      .populate('bus', 'busName busNumber busType totalSeats amenities')
      .populate('route', 'routeName origin destination stops distanceKm estimatedDuration');

    res.json({
      success: true,
      message: 'Bus schedule updated successfully',
      data: populated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a bus schedule
// @route   DELETE /api/bus-schedules/:id
// @access  Private/BusOperator(owner),Admin
export const deleteBusSchedule = async (req, res, next) => {
  try {
    const schedule = await BusSchedule.findById(req.params.id);
    if (!schedule) {
      res.status(404);
      throw new Error('Bus schedule not found');
    }

    if (req.user.role !== 'admin' && String(schedule.operator) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to delete this schedule');
    }

    const activeBookings = await BusBooking.exists({ schedule: schedule._id, status: 'confirmed' });
    if (activeBookings) {
      res.status(400);
      throw new Error('Cannot delete a schedule with confirmed passenger tickets; cancel the schedule instead');
    }

    await schedule.deleteOne();
    res.json({
      success: true,
      message: 'Bus schedule deleted successfully',
      data: { _id: req.params.id }
    });
  } catch (error) {
    next(error);
  }
};
