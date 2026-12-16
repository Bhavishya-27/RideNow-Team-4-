import Promotion from '../models/Promotion.js';
import { applyPromotionDiscount, getPaginationParams } from '../utils/fareUtils.js';

// @desc    Get promotions (admin sees all, others see active non-expired codes)
// @route   GET /api/promotions
// @access  Private
export const getPromotions = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, applicableTo } = req.query;

    const filter = {};
    if (req.user.role !== 'admin') {
      filter.isActive = true;
      filter.validUntil = { $gte: new Date() };
    }
    if (applicableTo) filter.applicableTo = applicableTo;
    if (search) {
      filter.$or = [
        { code: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } }
      ];
    }

    const [items, total] = await Promise.all([
      Promotion.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Promotion.countDocuments(filter)
    ]);

    res.json({
      success: true,
      message: 'Promotions retrieved successfully',
      data: {
        items,
        total,
        page,
        pages: Math.ceil(total / limit) || 1
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Validate a promo code for an order amount & target type
// @route   POST /api/promotions/validate
// @access  Private
export const validatePromotion = async (req, res, next) => {
  try {
    const { code, orderAmount, targetType } = req.body;
    if (!code) {
      res.status(400);
      throw new Error('Promo code is required');
    }

    const result = await applyPromotionDiscount(
      code,
      Number(orderAmount) || 0,
      targetType || 'ride'
    );

    res.json({
      success: true,
      message: 'Promo code applied successfully',
      data: result
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// @desc    Create a new promotion (Admin)
// @route   POST /api/promotions
// @access  Private/Admin
export const createPromotion = async (req, res, next) => {
  try {
    const {
      code,
      title,
      description,
      applicableTo,
      discountType,
      discountValue,
      maxDiscount,
      minOrderAmount,
      validUntil
    } = req.body;

    if (!code || !title || !discountType || !discountValue || !validUntil) {
      res.status(400);
      throw new Error('Code, title, discountType, discountValue, and validUntil are required');
    }

    const promo = await Promotion.create({
      code,
      title,
      description: description || '',
      applicableTo: applicableTo || 'all',
      discountType,
      discountValue: Number(discountValue),
      maxDiscount: maxDiscount !== undefined ? Number(maxDiscount) : 200,
      minOrderAmount: minOrderAmount !== undefined ? Number(minOrderAmount) : 0,
      validUntil,
      createdBy: req.user._id
    });

    res.status(201).json({
      success: true,
      message: 'Promotion created successfully',
      data: promo
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update promotion (Admin)
// @route   PUT /api/promotions/:id
// @access  Private/Admin
export const updatePromotion = async (req, res, next) => {
  try {
    const promo = await Promotion.findById(req.params.id);
    if (!promo) {
      res.status(404);
      throw new Error('Promotion not found');
    }

    const fields = [
      'code',
      'title',
      'description',
      'applicableTo',
      'discountType',
      'discountValue',
      'maxDiscount',
      'minOrderAmount',
      'validUntil',
      'isActive'
    ];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        promo[field] = req.body[field];
      }
    });

    const updated = await promo.save();
    res.json({
      success: true,
      message: 'Promotion updated successfully',
      data: updated
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete promotion (Admin)
// @route   DELETE /api/promotions/:id
// @access  Private/Admin
export const deletePromotion = async (req, res, next) => {
  try {
    const promo = await Promotion.findById(req.params.id);
    if (!promo) {
      res.status(404);
      throw new Error('Promotion not found');
    }

    await promo.deleteOne();
    res.json({
      success: true,
      message: 'Promotion deleted successfully',
      data: { _id: req.params.id }
    });
  } catch (error) {
    next(error);
  }
};
