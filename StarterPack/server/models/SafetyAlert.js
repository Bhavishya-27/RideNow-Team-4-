import mongoose from 'mongoose';

// Safety & SOS incident reports submitted by riders/drivers and resolved by Admin
const SafetyAlertSchema = new mongoose.Schema(
  {
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      default: null
    },
    busBooking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BusBooking',
      default: null
    },
    alertType: {
      type: String,
      enum: ['sos', 'route_deviation', 'driver_behavior', 'vehicle_issue', 'other'],
      default: 'sos'
    },
    location: {
      type: String,
      trim: true,
      default: ''
    },
    description: {
      type: String,
      required: [true, 'Description of the safety issue is required'],
      trim: true
    },
    status: {
      type: String,
      enum: ['open', 'investigating', 'resolved'],
      default: 'open'
    },
    adminNotes: {
      type: String,
      trim: true,
      default: ''
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('SafetyAlert', SafetyAlertSchema);
