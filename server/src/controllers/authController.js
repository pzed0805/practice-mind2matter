const asyncHandler = require('express-async-handler');
const { User, Firm } = require('../models');
const { signStaffToken } = require('../utils/tokens');
const { logAction } = require('../services/auditLogService');

/**
 * POST /api/auth/register-firm
 * Bootstraps a new Firm + its first Attorney user. Intended for initial setup only.
 */
const registerFirm = asyncHandler(async (req, res) => {
  const { firmName, name, email, password } = req.body;
  if (!firmName || !name || !email || !password) {
    res.status(400);
    throw new Error('firmName, name, email, and password are required.');
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(409);
    throw new Error('A user with this email already exists.');
  }

  const firm = await Firm.create({ name: firmName });
  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    firm: firm._id,
    name,
    email,
    passwordHash,
    role: 'Attorney',
  });

  const token = signStaffToken(user);
  res.status(201).json({ token, user: user.toSafeJSON(), firm });
});

/** POST /api/auth/login */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase() });
  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password.');
  }
  if (!user.active) {
    res.status(401);
    throw new Error('This account has been deactivated.');
  }

  const token = signStaffToken(user);

  await logAction({
    firm: user.firm,
    actingUser: user._id,
    actionType: 'Login',
    recordModel: 'User',
    recordId: user._id,
    description: `${user.name} logged in.`,
  });

  res.json({ token, user: user.toSafeJSON() });
});

/** GET /api/auth/me */
const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

module.exports = { registerFirm, login, getMe };
