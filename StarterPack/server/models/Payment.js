import mongoose from 'mongoose';

// Mock payment & invoice record for either a local Ride or a BusBooking
const PaymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    bookingType: {
      type: String,
      enum: ['ride', 'bus'],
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
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    method: {
      type: String,
      enum: ['upi', 'card', 'wallet', 'cash'],
      default: 'upi'
    },
    transactionId: {
      type: String,
      required: true,
      unique: true
    },
    invoiceNumber: {
      type: String,
      required: true,
      unique: true
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'refunded'],
      default: 'completed'
    },
    paidAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Payment', PaymentSchema);
