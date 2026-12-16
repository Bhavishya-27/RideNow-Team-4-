import mongoose from 'mongoose';

// Promotional discount codes created and managed by Admin
const PromotionSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Promo code is required'],
      unique: true,
      uppercase: true,
      trim: true
    },
    title: {
      type: String,
      required: [true, 'Promotion title is required'],
      trim: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    applicableTo: {
      type: String,
      enum: ['all', 'ride', 'bus'],
      default: 'all'
    },
    discountType: {
      type: String,
      enum: ['percentage', 'flat'],
      required: true
    },
    discountValue: {
      type: Number,
      required: true,
      min: [1, 'Discount value must be at least 1']
    },
    maxDiscount: {
      type: Number,
      min: 0,
      default: 200
    },
    minOrderAmount: {
      type: Number,
      min: 0,
      default: 0
    },
    validUntil: {
      type: Date,
      required: [true, 'Expiry date is required']
    },
    isActive: {
      type: Boolean,
      default: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model('Promotion', PromotionSchema);
