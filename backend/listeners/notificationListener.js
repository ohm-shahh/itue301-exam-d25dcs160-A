const parcelEvents = require('../events/parcelEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

parcelEvents.on('parcel-booked', async (payload) => {
  try {
    const { trackingId, destinationCity, email } = payload || {};
    console.log(
      `[NOTIFY] start ${new Date().toISOString()} trackingId=${trackingId} destination=${destinationCity} email=${email}`
    );

    await delay(2000);

    console.log(
      `[NOTIFY] done ${new Date().toISOString()} trackingId=${trackingId} email=${email}`
    );
  } catch (err) {
    console.error(`[NOTIFY] error ${new Date().toISOString()}`, err.message);
  }
});
