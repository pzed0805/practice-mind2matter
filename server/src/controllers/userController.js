const asyncHandler = require('express-async-handler');
const { User, Firm } = require('../models');
const { logAction } = require('../services/auditLogService');

/** POST /api/users - Attorney invites a Staff/Attorney user (Section 9.1) */
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, permissions, defaultHourlyRate } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(409);
    throw new Error('A user with this email already exists.');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    firm: req.firmId,
    name,
    email,
    passwordHash,
    role,
    permissions: permissions || {},
    defaultHourlyRate,
  });

  await logAction({
    firm: req.firmId,
    actingUser: req.user._id,
    actionType: 'Create',
    recordModel: 'User',
    recordId: user._id,
    description: `User "${name}" (${role}) added to the firm.`,
  });

  res.status(201).json(user.toSafeJSON());
});

/** GET /api/users */
const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ firm: req.firmId, active: true }).select('-passwordHash');
  res.json(users);
});

/** PATCH /api/users/:id/permissions - Section 9.1 staff configurable access + Section 10.2 audit */
const updatePermissions = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, firm: req.firmId });
  if (!user) {
    res.status(404);
    throw new Error('User not found.');
  }
  if (user.role === 'Attorney') {
    res.status(400);
    throw new Error('Attorneys always have full access; permissions cannot be restricted.');
  }

  const before = { ...user.permissions.toObject() };
  user.permissions = { ...user.permissions.toObject(), ...req.body.permissions };
  await user.save();

  // Section 10.2: "Permission changes are themselves logged as audit events."
  await logAction({
    firm: req.firmId,
    actingUser: req.user._id,
    actionType: 'PermissionChange',
    recordModel: 'User',
    recordId: user._id,
    description: `Permissions updated for ${user.name}.`,
    metadata: { before, after: user.permissions },
  });

  res.json(user.toSafeJSON());
});

/** PATCH /api/firm - Section 9.2 Firm Branding */
const updateFirmBranding = asyncHandler(async (req, res) => {
  const firm = await Firm.findById(req.firmId);
  const { name, logoUrl, contactEmail, contactPhone, address, practiceAreas, inactivityThresholdDays, defaultReminderIntervals } = req.body;

  if (name !== undefined) firm.name = name;
  if (logoUrl !== undefined) firm.logoUrl = logoUrl;
  if (contactEmail !== undefined) firm.contactEmail = contactEmail;
  if (contactPhone !== undefined) firm.contactPhone = contactPhone;
  if (address !== undefined) firm.address = address;
  if (practiceAreas !== undefined) firm.practiceAreas = practiceAreas;
  if (inactivityThresholdDays !== undefined) firm.inactivityThresholdDays = inactivityThresholdDays;
  if (defaultReminderIntervals !== undefined) firm.defaultReminderIntervals = defaultReminderIntervals;

  await firm.save();

  await logAction({
    firm: req.firmId,
    actingUser: req.user._id,
    actionType: 'Edit',
    recordModel: 'Firm',
    recordId: firm._id,
    description: 'Firm branding/settings updated.',
  });

  res.json(firm);
});

const getFirm = asyncHandler(async (req, res) => {
  const firm = await Firm.findById(req.firmId);
  res.json(firm);
});

module.exports = { createUser, listUsers, updatePermissions, updateFirmBranding, getFirm };
