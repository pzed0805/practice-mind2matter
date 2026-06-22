const asyncHandler = require('express-async-handler');
const { Matter, MatterTimelineEntry } = require('../models');
const { changeMatterStatus } = require('../services/matterService');
const { logAction } = require('../services/auditLogService');

/**
 * Matter controller - Section 1.4, 1.5, 1.6, 1.7. NOTE: no createMatter route here either -
 * per Section 1.3 the only Matter that originates a client relationship is created through
 * conversion. (A firm could later add a "new related matter for existing client" flow as a
 * distinct, explicitly-allowed creation path, but that's outside this spec's Section 1.3
 * constraint and intentionally not added here to avoid diluting the enforcement.)
 */

/** GET /api/matters */
const listMatters = asyncHandler(async (req, res) => {
  const { status, attorney, clientId } = req.query;
  const query = { firm: req.firmId };
  if (status) query.status = status;
  if (attorney) query.responsibleAttorney = attorney;
  if (clientId) query.clients = clientId;

  const matters = await Matter.find(query)
    .populate('clients', 'firstName lastName')
    .populate('responsibleAttorney', 'name')
    .sort({ updatedAt: -1 });
  res.json(matters);
});

/** GET /api/matters/:id - includes the auto-computed summary block (Section 1.7) */
const getMatter = asyncHandler(async (req, res) => {
  const matter = await Matter.findOne({ _id: req.params.id, firm: req.firmId })
    .populate('clients', 'firstName lastName email phone')
    .populate('responsibleAttorney', 'name')
    .populate('summary.nextDeadline.eventId');
  if (!matter) {
    res.status(404);
    throw new Error('Matter not found.');
  }
  res.json(matter);
});

/** GET /api/matters/:id/timeline - Section 1.6 immutable chronological timeline */
const getMatterTimeline = asyncHandler(async (req, res) => {
  const entries = await MatterTimelineEntry.find({ matter: req.params.id })
    .populate('actor', 'name')
    .sort({ createdAt: -1 });
  res.json(entries);
});

/** PATCH /api/matters/:id/status */
const updateMatterStatus = asyncHandler(async (req, res) => {
  const matter = await changeMatterStatus({
    matterId: req.params.id,
    newStatus: req.body.status,
    actingUser: req.user._id,
  });
  res.json(matter);
});

/** PATCH /api/matters/:id - general field updates incl. retainer agreed amount, billing type, custom fields */
const updateMatter = asyncHandler(async (req, res) => {
  const matter = await Matter.findOne({ _id: req.params.id, firm: req.firmId });
  if (!matter) {
    res.status(404);
    throw new Error('Matter not found.');
  }

  const { name, billingType, matterRateOverride, retainerAmountAgreed, customFieldValues, restrictedAccessUserIds } = req.body;
  if (name !== undefined) matter.name = name;
  if (billingType !== undefined) matter.billingType = billingType;
  if (matterRateOverride !== undefined) matter.matterRateOverride = matterRateOverride;
  if (retainerAmountAgreed !== undefined) matter.retainer.amountAgreed = retainerAmountAgreed;
  if (customFieldValues !== undefined) matter.customFieldValues = { ...matter.customFieldValues, ...customFieldValues };
  if (restrictedAccessUserIds !== undefined) matter.restrictedAccessUserIds = restrictedAccessUserIds;

  await matter.save();

  await logAction({
    firm: req.firmId,
    actingUser: req.user._id,
    actionType: 'Edit',
    recordModel: 'Matter',
    recordId: matter._id,
    description: 'Matter record updated.',
  });

  res.json(matter);
});

/** PATCH /api/matters/:id/retainer - manual retainer collection mark (Section 1.5) */
const markRetainerCollected = asyncHandler(async (req, res) => {
  const matter = await Matter.findOne({ _id: req.params.id, firm: req.firmId });
  if (!matter) {
    res.status(404);
    throw new Error('Matter not found.');
  }

  const { amountCollected } = req.body;
  matter.retainer.amountCollected = amountCollected;
  matter.retainer.collected = amountCollected >= matter.retainer.amountAgreed;
  matter.retainer.dateCollected = new Date();
  await matter.save();

  await logAction({
    firm: req.firmId,
    actingUser: req.user._id,
    actionType: 'Edit',
    recordModel: 'Matter',
    recordId: matter._id,
    description: `Retainer manually marked: $${amountCollected} collected.`,
  });

  res.json(matter);
});

module.exports = { listMatters, getMatter, getMatterTimeline, updateMatterStatus, updateMatter, markRetainerCollected };
