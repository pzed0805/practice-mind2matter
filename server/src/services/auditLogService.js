const { AuditLogEntry } = require('../models');

/**
 * Central audit logging service - Section 10.
 * Every service in the app that performs a create/edit/status-change/etc. calls this so the
 * audit log is always populated, never optional/forgotten on a route-by-route basis.
 */
async function logAction({
  firm,
  actingUser = null,
  actingClient = null,
  actorType = 'User',
  actionType,
  recordModel,
  recordId,
  description,
  metadata = {},
}) {
  return AuditLogEntry.create({
    firm,
    actingUser,
    actingClient,
    actorType,
    actionType,
    recordModel,
    recordId,
    description,
    metadata,
  });
}

module.exports = { logAction };
