const asyncHandler = require('express-async-handler');
const { Client } = require('../models');
const { logAction } = require('../services/auditLogService');

/**
 * Client controller - Section 1.2. NOTE: there is intentionally NO createClient handler/
 * route here - per Section 1.3, the only path to create a Client is leadConversionService
 * via the e-signature completion or manual-signature attestation flows.
 */

/** GET /api/clients */
const listClients = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const query = { firm: req.firmId };
  if (q) {
    query.$or = [
      { firstName: new RegExp(q, 'i') },
      { lastName: new RegExp(q, 'i') },
      { email: new RegExp(q, 'i') },
    ];
  }
  const clients = await Client.find(query).populate('matters', 'name status').sort({ lastName: 1 });
  res.json(clients);
});

/** GET /api/clients/:id */
const getClient = asyncHandler(async (req, res) => {
  const client = await Client.findOne({ _id: req.params.id, firm: req.firmId }).populate('matters');
  if (!client) {
    res.status(404);
    throw new Error('Client not found.');
  }
  res.json(client);
});

/** PATCH /api/clients/:id - contact info + custom field updates (Section 1.8) */
const updateClient = asyncHandler(async (req, res) => {
  const client = await Client.findOne({ _id: req.params.id, firm: req.firmId });
  if (!client) {
    res.status(404);
    throw new Error('Client not found.');
  }

  const { firstName, lastName, email, phone, address, customFieldValues } = req.body;
  if (firstName !== undefined) client.firstName = firstName;
  if (lastName !== undefined) client.lastName = lastName;
  if (email !== undefined) client.email = email;
  if (phone !== undefined) client.phone = phone;
  if (address !== undefined) client.address = address;
  if (customFieldValues !== undefined) {
    client.customFieldValues = { ...client.customFieldValues, ...customFieldValues };
  }
  await client.save();

  await logAction({
    firm: req.firmId,
    actingUser: req.user._id,
    actionType: 'Edit',
    recordModel: 'Client',
    recordId: client._id,
    description: `Client record updated.`,
  });

  res.json(client);
});

module.exports = { listClients, getClient, updateClient };
