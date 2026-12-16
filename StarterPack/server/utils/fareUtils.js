import FareRule from '../models/FareRule.js';
import Promotion from '../models/Promotion.js';

// Default fallback fare rules if database has not been seeded yet
const DEFAULT_FARE_RULES = {
  bike: { baseFare: 20, perKmRate: 8, perMinuteRate: 1, minimumFare: 25, surgeMultiplier: 1 },
  auto: { baseFare: 30, perKmRate: 12, perMinuteRate: 1.5, minimumFare: 40, surgeMultiplier: 1 },
  cab: { baseFare: 50, perKmRate: 16, perMinuteRate: 2, minimumFare: 70, surgeMultiplier: 1 }
};

// Calculate Haversine distance in km when lat/lng are provided
export const haversineDistanceKm = (lat1, lng1, lat2, lng2) => {
  if ([lat1, lng1, lat2, lng2].some((v) => typeof v !== 'number' || Number.isNaN(v))) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(0.5, Number((R * c).toFixed(2)));
};

// Validate a promo code and compute discount amount
export const applyPromotionDiscount = async (promoCode, orderAmount, targetType) => {
  if (!promoCode || !promoCode.trim()) {
    return { discountAmount: 0, appliedPromo: null };
  }

  const promo = await Promotion.findOne({
    code: promoCode.trim().toUpperCase(),
    isActive: true
  });

  if (!promo) {
    throw Object.assign(new Error('Invalid or inactive promo code'), { statusCode: 400 });
  }

  if (new Date(promo.validUntil) < new Date()) {
    throw Object.assign(new Error('Promo code has expired'), { statusCode: 400 });
  }

  if (promo.applicableTo !== 'all' && promo.applicableTo !== targetType) {
    throw Object.assign(
      new Error(`Promo code is only valid for ${promo.applicableTo} bookings`),
      { statusCode: 400 }
    );
  }

  if (orderAmount < promo.minOrderAmount) {
    throw Object.assign(
      new Error(`Minimum order amount of ₹${promo.minOrderAmount} required for this promo`),
      { statusCode: 400 }
    );
  }

  let discount = 0;
  if (promo.discountType === 'percentage') {
    discount = (orderAmount * promo.discountValue) / 100;
    if (promo.maxDiscount > 0) {
      discount = Math.min(discount, promo.maxDiscount);
    }
  } else {
    discount = promo.discountValue;
  }

  discount = Math.min(Math.round(discount), orderAmount);
  return { discountAmount: discount, appliedPromo: promo.code };
};

// Compute ride fare breakdown using FareRule + optional promo code
export const calculateRideFare = async ({ vehicleType, distanceKm, promoCode }) => {
  const rule =
    (await FareRule.findOne({ vehicleType, isActive: true })) ||
    DEFAULT_FARE_RULES[vehicleType];

  if (!rule) {
    throw Object.assign(new Error('Unsupported vehicle category'), { statusCode: 400 });
  }

  const dist = Number(distanceKm);
  if (Number.isNaN(dist) || dist < 0.5) {
    throw Object.assign(new Error('Distance must be at least 0.5 km'), { statusCode: 400 });
  }

  const estimatedDurationMin = Math.max(5, Math.round(dist * 3));
  const baseFare = Math.round(rule.baseFare * (rule.surgeMultiplier || 1));
  const distanceFare = Math.round(dist * rule.perKmRate * (rule.surgeMultiplier || 1));
  const subtotal = Math.max(rule.minimumFare, baseFare + distanceFare);

  const { discountAmount, appliedPromo } = await applyPromotionDiscount(
    promoCode,
    subtotal,
    'ride'
  );

  const fare = Math.max(0, subtotal - discountAmount);

  return {
    baseFare,
    distanceFare,
    subtotal,
    discountAmount,
    fare,
    estimatedDurationMin,
    appliedPromo
  };
};

// Shared pagination helper
export const getPaginationParams = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};
