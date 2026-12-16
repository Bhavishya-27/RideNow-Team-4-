import mongoose from 'mongoose';

// Physical bus registered by a Bus Operator
const BusSchema = new mongoose.Schema(
  {
    operator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    busName: {
      type: String,
      required: [true, 'Bus name is required'],
      trim: true
    },
    busNumber: {
      type: String,
      required: [true, 'Bus registration number is required'],
      unique: true,
      trim: true,
      uppercase: true
    },
    busType: {
      type: String,
      enum: ['AC Sleeper', 'AC Seater', 'Non-AC Seater', 'Volvo Multi-Axle'],
      required: [true, 'Bus type is required']
    },
    totalSeats: {
      type: Number,
      required: true,
      min: [10, 'Minimum 10 seats required'],
      max: [60, 'Maximum 60 seats allowed'],
      default: 40
    },
    amenities: {
      type: [String],
      default: ['AC', 'Charging Point']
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

export default mongoose.model('Bus', BusSchema);
