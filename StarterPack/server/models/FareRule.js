import mongoose from 'mongoose';

// Smart fare pricing rules per vehicle category, configurable by Admin
const FareRuleSchema = new mongoose.Schema(
  {
    vehicleType: {
      type: String,
      enum: ['bike', 'auto', 'cab'],
      required: true,
      unique: true
    },
    baseFare: {
      type: Number,
      required: true,
      min: 0
    },
    perKmRate: {
      type: Number,
      required: true,
      min: 0
    },
    perMinuteRate: {
      type: Number,
      min: 0,
      default: 1
    },
    minimumFare: {
      type: Number,
      required: true,
      min: 0
    },
    surgeMultiplier: {
      type: Number,
      min: 1,
      default: 1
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

export default mongoose.model('FareRule', FareRuleSchema);
