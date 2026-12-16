import mongoose from 'mongoose';

// Bus ticket reservation made by a Rider for one or more seats on a BusSchedule
const BusBookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      default: () => `RNB-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`
    },
    rider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BusSchedule',
      required: true
    },
    seats: {
      type: [String],
      required: [true, 'At least one seat must be selected'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one seat must be selected'
      }
    },
    passengerNames: {
      type: [String],
      default: []
    },
    totalFare: {
      type: Number,
      required: true,
      min: 0
    },
    discountAmount: {
      type: Number,
      default: 0
    },
    finalFare: {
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
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed'
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid'],
      default: 'unpaid'
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('BusBooking', BusBookingSchema);
