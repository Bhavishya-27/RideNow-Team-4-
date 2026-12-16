import mongoose from 'mongoose';

// Stores driver licence, vehicle info, admin approval state, and live availability
const DriverProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    licenseNumber: {
      type: String,
      required: [true, 'Driving licence number is required'],
      trim: true
    },
    licenseExpiry: {
      type: Date,
      required: [true, 'Licence expiry date is required']
    },
    licenseDocument: {
      type: String,
      default: ''
    },
    vehicleType: {
      type: String,
      enum: ['bike', 'auto', 'cab'],
      required: [true, 'Vehicle category is required']
    },
    vehicleModel: {
      type: String,
      required: [true, 'Vehicle model is required'],
      trim: true
    },
    vehicleNumber: {
      type: String,
      required: [true, 'Vehicle registration number is required'],
      trim: true,
      uppercase: true
    },
    vehicleColor: {
      type: String,
      trim: true,
      default: 'Silver'
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    rejectionReason: {
      type: String,
      default: ''
    },
    isAvailable: {
      type: Boolean,
      default: false
    },
    currentLocation: {
      address: { type: String, trim: true, default: 'City Center' },
      lat: { type: Number, default: 12.9716 },
      lng: { type: Number, default: 77.5946 }
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: 5
    },
    ratingCount: {
      type: Number,
      default: 0
    },
    totalEarnings: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('DriverProfile', DriverProfileSchema);
