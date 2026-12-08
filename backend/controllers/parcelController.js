const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const calcCharge = require('../utils/calcCharge');
const generateTrackingId = require('../utils/trackingId');
const parcelEvents = require('../events/parcelEvents');

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const createParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType = 'standard' } = req.body;

    if (!originHubId) {
      return res.status(400).json({
        success: false,
        message: 'originHubId is required',
      });
    }

    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: !hub
          ? 'Origin hub does not exist'
          : 'Selected origin hub is currently not operational',
      });
    }

    // Server is the source of truth for charge; ignore any client-supplied charge
    const charge = calcCharge(weightKg, serviceType);
    const trackingId = await generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: hub._id,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType,
      charge,
    });

    const customer = await Customer.findById(req.user.id).select('email').lean();

    // Fire-and-forget notification event so 201 response is immediate
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer ? customer.email : '',
    });

    return res.status(201).json({
      success: true,
      trackingId: parcel.trackingId,
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
};

const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      data: parcels,
    });
  } catch (err) {
    return next(err);
  }
};

const cancelParcel = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own parcels',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only booked parcels can be cancelled',
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
};

const updateParcelStatus = async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cancelled parcels cannot move to another status',
      });
    }

    const currentIndex = STATUS_FLOW.indexOf(parcel.status);
    const requestedStatus = req.body && req.body.status !== undefined
      ? req.body.status
      : STATUS_FLOW[currentIndex + 1];

    const nextIndex = STATUS_FLOW.indexOf(requestedStatus);

    if (currentIndex === -1 || nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${parcel.status}" to "${requestedStatus || 'none'}"`,
      });
    }

    parcel.status = requestedStatus;
    await parcel.save();

    return res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
