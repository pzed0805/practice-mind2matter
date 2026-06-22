const asyncHandler = require('express-async-handler');
const { verifyStaffToken } = require('../utils/tokens');
const { User } = require('../models');

/**
 * Staff auth - Section 9.1 Roles & Permissions
 * Attaches req.user (full Mongoose doc) and req.firmId from a Bearer JWT. Used on every
 * non-portal, non-public route.
 */
const requireStaffAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    res.status(401);
    throw new Error('Authentication required.');
  }

  let payload;
  try {
    payload = verifyStaffToken(token);
  } catch (err) {
    res.status(401);
    throw new Error('Invalid or expired session.');
  }

  if (payload.kind !== 'staff') {
    res.status(401);
    throw new Error('Invalid token type for this endpoint.');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.active) {
    res.status(401);
    throw new Error('User not found or inactive.');
  }

  req.user = user;
  req.firmId = user.firm;
  next();
});

/** Restricts a route to Attorney role only. */
const requireAttorney = (req, res, next) => {
  if (req.user.role !== 'Attorney') {
    res.status(403);
    throw new Error('This action requires Attorney role.');
  }
  next();
};

/** Section 9.1: Staff/Paralegal access is configurable, typically excluding billing rate
 * visibility and trust-level financial detail. Use on routes that expose rate/trust data. */
const requirePermission = (permissionKey) => (req, res, next) => {
  if (!req.user.permissions[permissionKey]) {
    res.status(403);
    throw new Error('You do not have permission to view this information.');
  }
  next();
};

module.exports = { requireStaffAuth, requireAttorney, requirePermission };
