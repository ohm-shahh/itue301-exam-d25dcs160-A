/**
 * Compute courier charge in INR.
 * Base: 50 + 20 * weightKg. Express service multiplies total by 1.5.
 * Rounded to nearest rupee. (e.g., 2 kg express = 135)
 */
const calcCharge = (weightKg, serviceType = 'standard') => {
  const base = 50 + 20 * Number(weightKg);
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
};

module.exports = calcCharge;
