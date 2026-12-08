require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const calcCharge = require('../utils/calcCharge');

const HUB_DATA = [
  {
    name: 'Vadodara Central Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: true,
  },
  {
    name: 'Ahmedabad West Hub',
    city: 'Ahmedabad',
    pincode: '380015',
    isOperational: true,
  },
  {
    name: 'Mumbai Andheri Hub',
    city: 'Mumbai',
    pincode: '400053',
    isOperational: true,
  },
  {
    name: 'Delhi Okhla Hub',
    city: 'Delhi',
    pincode: '110020',
    isOperational: false,
  },
];

const upsertUser = async ({ name, email, password, phone, role }) => {
  let user = await Customer.findOne({ email });
  if (!user) {
    user = await Customer.create({ name, email, password, phone, role });
  }
  return user;
};

const runSeed = async () => {
  try {
    await connectDB();

    const hubs = [];
    for (const hubInfo of HUB_DATA) {
      const hub = await Hub.findOneAndUpdate(
        { name: hubInfo.name },
        { $set: hubInfo },
        { upsert: true, new: true, runValidators: true }
      );
      hubs.push(hub);
    }

    await upsertUser({
      name: 'Rohan Mehta (Agent)',
      email: 'agent@swiftparcel.test',
      password: 'Agent@123',
      phone: '9876500001',
      role: 'agent',
    });

    const demoCustomer = await upsertUser({
      name: 'Aarav Patel',
      email: 'customer@swiftparcel.test',
      password: 'Customer@123',
      phone: '9876500002',
      role: 'customer',
    });

    const sampleParcels = [
      {
        trackingId: 'SP1700000001001',
        destinationCity: 'Mumbai',
        weightKg: 2,
        serviceType: 'express',
        status: 'booked',
        originHubId: hubs[0]._id,
      },
      {
        trackingId: 'SP1700000001002',
        destinationCity: 'Pune',
        weightKg: 4.5,
        serviceType: 'standard',
        status: 'in-transit',
        originHubId: hubs[1]._id,
      },
      {
        trackingId: 'SP1700000001003',
        destinationCity: 'Bengaluru',
        weightKg: 1.5,
        serviceType: 'express',
        status: 'out-for-delivery',
        originHubId: hubs[2]._id,
      },
      {
        trackingId: 'SP1700000001004',
        destinationCity: 'Surat',
        weightKg: 3,
        serviceType: 'standard',
        status: 'delivered',
        originHubId: hubs[0]._id,
      },
      {
        trackingId: 'SP1700000001005',
        destinationCity: 'Jaipur',
        weightKg: 0.8,
        serviceType: 'standard',
        status: 'cancelled',
        originHubId: hubs[1]._id,
      },
    ];

    for (const item of sampleParcels) {
      const charge = calcCharge(item.weightKg, item.serviceType);
      await Parcel.findOneAndUpdate(
        { trackingId: item.trackingId },
        {
          $setOnInsert: {
            ...item,
            customerId: demoCustomer._id,
            charge,
          },
        },
        { upsert: true, new: true, runValidators: true }
      );
    }

    console.log('Seed completed successfully.');
    console.log('Demo agent: agent@swiftparcel.test / Agent@123');
    console.log('Demo customer: customer@swiftparcel.test / Customer@123');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

runSeed();
