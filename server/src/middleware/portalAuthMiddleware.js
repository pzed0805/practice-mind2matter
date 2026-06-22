const asyncHandler = require('express-async-handler');
const { verifyPortalToken } = require('../utils/tokens');
const { Client, Matter } = require('../models');

/**
 * Portal auth - Section 7.1 Access Logic
 * "Each client is issued portal credentials scoped to their own client record and linked
 * matters only - a client cannot see any other client's data under any condition."
 * Attaches req.client (the authenticated Client doc) and req.firmId. Every portal route
 * must additionally verify any matter/invoice/document being accessed belongs to this
 * client (see requirePortalMatterOwnership below) - scoping by firm alone is NOT sufficient.
 */
const requirePortalAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    res.status(401);
    throw new Error('Portal authentication required.');
  }

  let payload;
  try {
    payload = verifyPortalToken(token);
  } catch (err) {
    res.status(401);
    throw new Error('Invalid or expired portal session.');
  }

  if (payload.kind !== 'portal') {
    res.status(401);
    throw new Error('Invalid token type for this endpoint.');
  }

  const client = await Client.findById(payload.sub);
  if (!client || !client.portalAccess.enabled) {
    res.status(401);
    throw new Error('Portal access not found or disabled.');
  }

  req.client = client;
  req.firmId = client.firm;
  next();
});

/** Verifies the matter referenced in the request actually belongs to the authenticated
 * client - the hard backstop for "a client cannot see any other client's data." */
const requirePortalMatterOwnership = asyncHandler(async (req, res, next) => {
  const matterId = req.params.matterId || req.params.id || req.body.matter;
  const matter = await Matter.findById(matterId);
  if (!matter) {
    res.status(404);
    throw new Error('Matter not found.');
  }
  const owned = matter.clients.some((id) => String(id) === String(req.client._id));
  if (!owned) {
    res.status(403);
    throw new Error('You do not have access to this matter.');
  }
  req.matter = matter;
  next();
});

module.exports = { requirePortalAuth, requirePortalMatterOwnership };
