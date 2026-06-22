const asyncHandler = require('express-async-handler');
const { BillingRate, User, TimeEntry, Timer } = require('../models');
const { createManualTimeEntry, startTimer, stopTimer } = require('../services/timeEntryService');
const { createFixedCharge } = require('../services/fixedChargeService');
const { logAction } = require('../services/auditLogService');

/** POST /api/billing-rates - Section 6.1 set practice-area or matter-level override */
const setBillingRate = asyncHandler(async (req, res) => {
  const { attorney, level, practiceArea, matter, rate } = req.body;
  const billingRate = await BillingRate.create({
    firm: req.firmId,
    attorney,
    level,
    practiceArea: level === 'PracticeArea' ? practiceArea : null,
    matter: level === 'Matter' ? matter : null,
    rate,
    effectiveFrom: new Date(),
  });

  await logAction({
    firm: req.firmId,
    actingUser: req.user._id,
    actionType: 'Edit',
    recordModel: 'BillingRate',
    recordId: billingRate._id,
    description: `${level} billing rate of $${rate}/hr set for attorney ${attorney}.`,
  });

  res.status(201).json(billingRate);
});

/** PATCH /api/billing-rates/attorney-default - Section 6.1 firm-wide default per attorney */
const setAttorneyDefaultRate = asyncHandler(async (req, res) => {
  const { attorneyId, rate } = req.body;
  const attorney = await User.findOne({ _id: attorneyId, firm: req.firmId });
  if (!attorney) {
    res.status(404);
    throw new Error('Attorney not found.');
  }
  attorney.defaultHourlyRate = rate;
  await attorney.save();

  await logAction({
    firm: req.firmId,
    actingUser: req.user._id,
    actionType: 'Edit',
    recordModel: 'User',
    recordId: attorney._id,
    description: `Firm-wide default rate set to $${rate}/hr for ${attorney.name}.`,
  });

  res.json(attorney.toSafeJSON());
});

/** GET /api/billing-rates?attorney= */
const listBillingRates = asyncHandler(async (req, res) => {
  const { attorney } = req.query;
  const query = { firm: req.firmId };
  if (attorney) query.attorney = attorney;
  const rates = await BillingRate.find(query).sort({ effectiveFrom: -1 });
  res.json(rates);
});

/** POST /api/time-entries - Section 6.2 manual entry */
const postTimeEntry = asyncHandler(async (req, res) => {
  const { matterId, attorneyId, date, durationMinutes, clientFacingDescription, internalNote } = req.body;
  const entry = await createManualTimeEntry({
    firmId: req.firmId,
    matterId,
    attorneyId: attorneyId || req.user._id,
    date: date || new Date(),
    durationMinutes,
    clientFacingDescription,
    internalNote,
    actingUser: req.user._id,
  });
  res.status(201).json(entry);
});

/** GET /api/time-entries?matterId=&attorneyId=&billingStatus= */
const listTimeEntries = asyncHandler(async (req, res) => {
  const { matterId, attorneyId, billingStatus } = req.query;
  const query = { firm: req.firmId };
  if (matterId) query.matter = matterId;
  if (attorneyId) query.attorney = attorneyId;
  if (billingStatus) query.billingStatus = billingStatus;

  // Section 9.1: Staff without viewBillingRates permission should not see rate/lineAmount.
  let projection = '';
  if (!req.user.permissions.viewBillingRates) {
    projection = '-rateApplied -lineAmount -internalNote';
  }

  const entries = await TimeEntry.find(query, projection).populate('attorney', 'name').sort({ date: -1 });
  res.json(entries);
});

/** POST /api/time-entries/timer/start - Section 6.2 concurrent timers */
const postStartTimer = asyncHandler(async (req, res) => {
  const { matterId, clientFacingDescription, internalNote } = req.body;
  const timer = await startTimer({
    firmId: req.firmId,
    matterId,
    attorneyId: req.user._id,
    clientFacingDescription,
    internalNote,
  });
  res.status(201).json(timer);
});

/** GET /api/time-entries/timer/active - list this user's currently running timers */
const listActiveTimers = asyncHandler(async (req, res) => {
  const timers = await Timer.find({ firm: req.firmId, attorney: req.user._id }).populate('matter', 'name');
  res.json(timers);
});

/** POST /api/time-entries/timer/:id/stop */
const postStopTimer = asyncHandler(async (req, res) => {
  const entry = await stopTimer({
    timerId: req.params.id,
    actingUser: req.user._id,
    clientFacingDescription: req.body.clientFacingDescription,
    internalNote: req.body.internalNote,
  });
  res.json(entry);
});

/** POST /api/fixed-charges - Section 6.3 */
const postFixedCharge = asyncHandler(async (req, res) => {
  const { matterId, date, amount, clientFacingDescription, internalNote, billable } = req.body;
  const charge = await createFixedCharge({
    firmId: req.firmId,
    matterId,
    date,
    amount,
    clientFacingDescription,
    internalNote,
    billable: billable !== false,
    actingUser: req.user._id,
  });
  res.status(201).json(charge);
});

module.exports = {
  setBillingRate,
  setAttorneyDefaultRate,
  listBillingRates,
  postTimeEntry,
  listTimeEntries,
  postStartTimer,
  listActiveTimers,
  postStopTimer,
  postFixedCharge,
};
