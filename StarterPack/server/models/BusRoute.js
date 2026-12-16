import mongoose from 'mongoose';

// Intercity or regional bus route created by a Bus Operator
const BusRouteSchema = new mongoose.Schema(
  {
    operator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    routeName: {
      type: String,
      required: [true, 'Route name is required'],
      trim: true
    },
    origin: {
      type: String,
      required: [true, 'Origin city is required'],
      trim: true
    },
    destination: {
      type: String,
      required: [true, 'Destination city is required'],
      trim: true
    },
    stops: {
      type: [String],
      default: []
    },
    distanceKm: {
      type: Number,
      required: [true, 'Distance in km is required'],
      min: 1
    },
    estimatedDuration: {
      type: String,
      required: [true, 'Estimated duration is required'],
      trim: true
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('BusRoute', BusRouteSchema);
