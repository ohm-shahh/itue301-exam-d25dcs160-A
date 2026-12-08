const Parcel = require('../models/Parcel');

/**
 * Generate a unique tracking ID in the format: SP<epochMs><4-digit-random>.
 */
const generateTrackingId = async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const randomFour = Math.floor(1000 + Math.random() * 9000);
    const candidate = `SP${Date.now()}${randomFour}`;
    const exists = await Parcel.exists({ trackingId: candidate });
    if (!exists) {
      return candidate;
    }
  }
  throw new Error('Could not generate a unique tracking ID');
};

module.exports = generateTrackingId;
