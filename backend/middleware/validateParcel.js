const ALLOWED_SERVICES = ['standard', 'express'];

/**
 * Validates parcel booking payload before any database call.
 */
const validateParcel = (req, res, next) => {
  const { destinationCity, weightKg, serviceType } = req.body;

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'destinationCity must be a non-empty string',
    });
  }

  if (typeof weightKg !== 'number' || !Number.isFinite(weightKg)) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a valid number',
    });
  }

  if (serviceType !== undefined && !ALLOWED_SERVICES.includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: 'serviceType must be either "standard" or "express"',
    });
  }

  return next();
};

module.exports = validateParcel;
