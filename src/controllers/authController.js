const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const respondWithToken = (res, status, user) => {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
  res.status(status).json({ token, user: { id: user._id, name: user.name, email: user.email } });
};

exports.register = async (req, res) => {
  const { name, email, password } = req.body || {};
  // bcrypt only uses the first 72 bytes of a password.
  if (typeof password === 'string' && Buffer.byteLength(password) > 72) {
    throw new AppError(400, 'Password must be at most 72 bytes');
  }
  const user = await User.create({ name, email, password });
  respondWithToken(res, 201, user);
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw new AppError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new AppError(401, 'Invalid email or password');
  }
  respondWithToken(res, 200, user);
};

exports.me = (req, res) => {
  const { _id: id, name, email } = req.user;
  res.json({ id, name, email });
};
 