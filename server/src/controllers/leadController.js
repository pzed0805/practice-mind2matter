const asyncHandler = require('express-async-handler');
const { Lead } = require('../models');
const { checkConflicts } = require('../services/conflictCheckService');
const { logAction } = require('../services/auditLogService');
const { sendEngagementLetter } = require('../services/intakeService');
const { markEngagementSignedManually } = require('../services/matterService');

/** POST /api/leads - manual lead creation (Section 1.1) */
const createLead = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone, practiceArea, matterDescription, opposingParties, referralSource, responsibleAttorney } = req.body;

  const { conflictFlag, conflictDetails } = await checkConflicts(req.firmId, opposingParties || []);

  const lead = await Lead.create({
    firm: req.firmId,
    firstName,
    lastName,
    email,
    phone,
    practiceArea,
    matterDescription,
    opposingParties: opposingParties || [],
    referralSource,
    responsibleAttorney,
    conflictFlag,
    conflictDetails,
    source: 'Manual',
    createdBy: req.user._id,
  });

  await logAction({
    firm: req.firmId,
    actingUser: req.user._id,
    actionType: 'Create',
    recordModel: 'Lead',
    recordId: lead._id,
    description: `Lead created manually for ${firstName} ${lastName}.${conflictFlag ? ' CONFLICT FLAGGED.' : ''}`,
  });

  res.status(201).json(lead);
});

/** GET /api/leads */
const listLeads = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const query = { firm: req.firmId };
  if (status) query.status = status;
  const leads = await Lead.find(query).populate('responsibleAttorney', 'name').sort({ createdAt: -1 });
  res.json(leads);
});

/** GET /api/leads/:id */
const getLead = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, firm: req.firmId })
    .populate('responsibleAttorney', 'name')
    .populate('convertedClient')
    .populate('convertedMatter');
  if (!lead) {
    res.status(404);
    throw new Error('Lead not found.');
  }
  res.json(lead);
});

/** PATCH /api/leads/:id - update status (accept/decline/lost), not conversion */
const updateLeadStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (status === 'Converted') {
    res.status(400);
    throw new Error('Leads cannot be manually set to Converted - conversion only occurs via the engagement signature event (Section 1.3).');
  }

  const lead = await Lead.findOne({ _id: req.params.id, firm: req.firmId });
  if (!lead) {
    res.status(404);
    throw new Error('Lead not found.');
  }

  const oldStatus = lead.status;
  lead.status = status;
  await lead.save();

  await logAction({
    firm: req.firmId,
    actingUser: req.user._id,
    actionType: 'StatusChange',
    recordModel: 'Lead',
    recordId: lead._id,
    description: `Lead status changed from "${oldStatus}" to "${status}".`,
  });

  res.json(lead);
});

/** POST /api/leads/:id/send-engagement-letter - Section 2.2 last bullet */
const sendEngagementLetterHandler = asyncHandler(async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, firm: req.firmId });
  if (!lead) {
    res.status(404);
    throw new Error('Lead not found.');
  }
  const result = await sendEngagementLetter({
    leadId: lead._id,
    documentLabel: req.body.documentLabel,
    sentBy: req.user._id,
  });
  res.json(result);
});

/**
 * POST /api/leads/:id/mark-engagement-signed-manually
 * Section 1.3: "...or marked as signed by attorney record if executed outside the system."
 * Restricted to Attorney role since this is an attestation of a legal fact.
 */
const markEngagementSignedManuallyHandler = asyncHandler(async (req, res) => {
  const { matterName, practiceArea, retainerAmountAgreed, billingType } = req.body;

  const result = await markEngagementSignedManually({
    leadId: req.params.id,
    matterName,
    practiceArea,
    responsibleAttorney: req.user._id,
    retainerAmountAgreed,
    billingType,
    actingUser: req.user._id,
  });

  res.json(result);
});

module.exports = {
  createLead,
  listLeads,
  getLead,
  updateLeadStatus,
  sendEngagementLetterHandler,
  markEngagementSignedManuallyHandler,
};
