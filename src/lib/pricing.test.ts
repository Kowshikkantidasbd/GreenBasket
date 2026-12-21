import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderTotals,
  getDiscountPercent,
  getEffectiveUnitPrice,
  validateCoupon,
  validatePassword,
} from './pricing.ts';

test('getEffectiveUnitPrice respects valid discounts and falls back to regular price', () => {
  assert.equal(getEffectiveUnitPrice({ regularPrice: 10, discountedPrice: 7.5 }), 7.5);
  assert.equal(getEffectiveUnitPrice({ regularPrice: 10, discountedPrice: null }), 10);
  assert.equal(getEffectiveUnitPrice({ regularPrice: 10, discountedPrice: 12 }), 10);
});

test('getDiscountPercent calculates integer percentage', () => {
  assert.equal(getDiscountPercent(10, 7.5), 25);
  assert.equal(getDiscountPercent(8, null), 0);
});

test('calculateOrderTotals computes subtotal, product savings, delivery threshold, and coupon discount', () => {
  const coupon = {
    _id: 'c1',
    code: 'FRESH10',
    discountPercent: 10,
    minOrderAmount: 20,
    maxUses: 100,
    usedCount: 5,
    expiresAt: '2099-01-01T00:00:00.000Z',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const result = calculateOrderTotals({
    items: [
      { regularPrice: 10, unitPrice: 8, quantity: 3 },
    ],
    coupon,
    now: new Date('2026-06-01T00:00:00.000Z'),
  });

  assert.equal(result.regularSubtotal, 30);
  assert.equal(result.subtotal, 24);
  assert.equal(result.productSavings, 6);
  assert.equal(result.couponDiscount, 2.4);
  assert.equal(result.deliveryCharge, 4.99);
  assert.equal(result.finalPayable, 26.59);
  assert.equal(result.totalQuantity, 3);
});

test('calculateOrderTotals waives delivery fee when discounted subtotal meets threshold', () => {
  const result = calculateOrderTotals({
    items: [{ regularPrice: 50, unitPrice: 50, quantity: 1 }],
  });
  assert.equal(result.deliveryCharge, 0);
  assert.equal(result.finalPayable, 50);
});

test('validateCoupon rejects expired or over-limit coupons', () => {
  const expired = validateCoupon(
    {
      _id: 'c2',
      code: 'OLD',
      discountPercent: 15,
      minOrderAmount: 10,
      maxUses: 10,
      usedCount: 1,
      expiresAt: '2020-01-01T00:00:00.000Z',
      isActive: true,
      createdAt: '2020-01-01T00:00:00.000Z',
    },
    30,
    new Date('2026-06-01T00:00:00.000Z')
  );
  assert.equal(expired.valid, false);
});

test('validatePassword enforces uppercase, lowercase, and minimum 6 characters', () => {
  assert.equal(validatePassword('Abc123').valid, true);
  assert.equal(validatePassword('abc123').valid, false);
  assert.equal(validatePassword('ABC123').valid, false);
  assert.equal(validatePassword('Abc1').valid, false);
});
