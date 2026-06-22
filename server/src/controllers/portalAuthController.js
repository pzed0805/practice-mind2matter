const asyncHandler = require('express-async-handler');
const bcrypt = require('bcryptjs');
const { Client } = require('../models');
const { signPortalToken } = require('../utils/tokens');
const { logAction } = require('../services/auditLogService');

/**
 * POST /api/portal/auth/set-password
 * One-time password setup for a client whose portal access was just granted at conversion
 * (Section 7.1/1.3). In production this would be invoked via a tokenized invite email link;
 * here it's a direct endpoint since email delivery is out of scope.
 */
const setPortalPassword = asyncHandler(async (req, res) => {
  const { clientId, password } = req.body;
  const client = await Client.findById(clientId);
  if (!client) {
    res.status(404);
    throw new Error('Client not found.');
  }
  if (!client.portalAccess.enabled) {
    res.status(403);
    throw new Error('Portal access is not enabled for this client.');
  }
  client.portalAccess.passwordHash = await bcrypt.hash(password, 10);
  await client.save();
  res.json({ message: 'Portal password set successfully.' });
});

/** POST /api/portal/auth/login */
const portalLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const client = await Client.findOne({ email: (email || '').toLowerCase() });
  if (!client || !client.portalAccess.enabled || !client.portalAccess.passwordHash) {
    res.status(401);
    throw new Error('Invalid credentials or portal access not yet set up.');
  }

  const match = await bcrypt.compare(password, client.portalAccess.passwordHash);
  if (!match) {
    res.status(401);
    throw new Error('Invalid credentials.');
  }

  client.portalAccess.lastLoginAt = new Date();
  await client.save();

  const token = signPortalToken(client);

  await logAction({
    firm: client.firm,
    actingClient: client._id,
    actorType: 'Client',
    actionType: 'Login',
    recordModel: 'Client',
    recordId: client._id,
    description: `${client.firstName} ${client.lastName} logged into the client portal.`,
  });

  res.json({ token, client: { id: client._id, firstName: client.firstName, lastName: client.lastName, email: client.email } });
});

const getPortalMe = asyncHandler(async (req, res) => {
  res.json({
    client: {
      id: req.client._id,
      firstName: req.client.firstName,
      lastName: req.client.lastName,
      email: req.client.email,
      matters: req.client.matters,
    },
  });
});

module.exports = { setPortalPassword, portalLogin, getPortalMe };
