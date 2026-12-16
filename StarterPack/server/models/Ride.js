import mongoose from 'mongoose';

// Represents a local ride booking (bike, auto, or cab) and its full lifecycle
const RideSchema = new mongoose.Schema(
  {
    rider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    driverProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DriverProfile',
      default: null
    },
    vehicleType: {
      type: String,
      enum: ['bike', 'auto', 'cab'],
      required: [true, 'Vehicle type is required']
    },
    pickup: {
      address: { type: String, required: [true, 'Pickup address is required'], trim: true },
      lat: { type: Number, default: null },
      lng: { type: Number, default: null }
    },
    destination: {
      address: { type: String, required: [true, 'Destination address is required'], trim: true },
      lat: { type: Number, default: null },
      lng: { type: Number, default: null }
    },
    distanceKm: {
      type: Number,
      required: [true, 'Distance is required'],
      min: [0.5, 'Distance must be at least 0.5 km']
    },
    estimatedDurationMin: {
      type: Number,
      default: 15
    },
    baseFare: {
      type: Number,
      required: true
    },
    distanceFare: {
      type: Number,
      required: true
    },
    discountAmount: {
      type: Number,
      default: 0
    },
    fare: {
      type: Number,
      required: true,
      min: 0
    },
    promoCode: {
      type: String,
      default: null
    },
    status: {
      type: String,
      enum: ['requested', 'accepted', 'arrived', 'in_progress', 'completed', 'cancelled'],
      default: 'requested'
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid'],
      default: 'unpaid'
    },
    otp: {
      type: String,
      default: () => String(Math.floor(1000 + Math.random() * 9000))
    },
    rejectedDrivers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },
    feedback: {
      type: String,
      trim: true,
      default: ''
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Ride', RideSchema);
