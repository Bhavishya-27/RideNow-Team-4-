import mongoose from 'mongoose';

// Scheduled bus departure linking a Bus and a BusRoute with live seat inventory
const BusScheduleSchema = new mongoose.Schema(
  {
    operator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    bus: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bus',
      required: [true, 'Bus is required']
    },
    route: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BusRoute',
      required: [true, 'Route is required']
    },
    departureTime: {
      type: Date,
      required: [true, 'Departure time is required']
    },
    arrivalTime: {
      type: Date,
      required: [true, 'Arrival time is required']
    },
    farePerSeat: {
      type: Number,
      required: [true, 'Fare per seat is required'],
      min: [1, 'Fare must be positive']
    },
    // Tracks occupied seat labels (e.g. "S1", "S2") to prevent double-booking
    bookedSeats: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ['scheduled', 'boarding', 'departed', 'completed', 'cancelled'],
      default: 'scheduled'
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('BusSchedule', BusScheduleSchema);
