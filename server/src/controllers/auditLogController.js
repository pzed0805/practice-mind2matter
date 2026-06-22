const asyncHandler = require('express-async-handler');
const { AuditLogEntry } = require('../models');

/**
 * Audit log controller - Section 10. Read-only by design: no POST/PATCH/DELETE routes are
 * wired for this resource anywhere in the app (entries are written exclusively via
 * auditLogService.logAction from other services). "Queryable by user, by record/matter, by
 * action type, and by date range."
 */
const listAuditLog = asyncHandler(async (req, res) => {
  const { actingUser, recordModel, recordId, actionType, from, to } = req.query;
  const query = { firm: req.firmId };
  if (actingUser) query.actingUser = actingUser;
  if (recordModel) query.recordModel = recordModel;
  if (recordId) query.recordId = recordId;
  if (actionType) query.actionType = actionType;
  if (from || to) {
    query.createdAt = {};
    if (from) query.createdAt.$gte = new Date(from);
    if (to) query.createdAt.$lte = new Date(to);
  }

  const entries = await AuditLogEntry.find(query)
    .populate('actingUser', 'name')
    .populate('actingClient', 'firstName lastName')
    .sort({ createdAt: -1 })
    .limit(500);

  res.json(entries);
});

module.exports = { listAuditLog };
