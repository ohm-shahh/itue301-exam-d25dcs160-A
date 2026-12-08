const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

const signToken = (customer) =>
  jwt.sign({ id: customer._id, role: customer.role }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

const sanitizeCustomer = (customer) => ({
  _id: customer._id,
  name: customer.name,
  email: customer.email,
  phone: customer.phone,
  role: customer.role,
  createdAt: customer.createdAt,
  updatedAt: customer.updatedAt,
});

const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    // Role is always forced to 'customer' regardless of request body
    const customer = await Customer.create({
      name,
      email,
      password,
      phone,
      role: 'customer',
    });

    const token = signToken(customer);
    const safeCustomer = sanitizeCustomer(customer);

    return res.status(201).json({
      success: true,
      message: 'Customer registered successfully',
      token,
      customer: safeCustomer,
      data: safeCustomer,
    });
  } catch (err) {
    return next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const customer = await Customer.findOne({ email: String(email).toLowerCase().trim() }).select(
      '+password'
    );

    if (!customer || !(await customer.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const token = signToken(customer);
    const safeCustomer = sanitizeCustomer(customer);

    return res.status(200).json({
      success: true,
      token,
      customer: safeCustomer,
      data: {
        token,
        customer: safeCustomer,
      },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = { register, login };
