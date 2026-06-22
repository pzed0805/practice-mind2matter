const { TimeEntry, Timer, Matter } = require('../models');
const { resolveRate } = require('./billingRateService');
const { addTimelineEntry } = require('./matterTimelineService');
const { logAction } = require('./auditLogService');

/**
 * Time Entry service - Section 6.2 Time Entry
 * Supports both manual entry and a running-timer flow (Section 6.2: "Multiple timers can
 * run concurrently across different matters for the same user"). Rate resolution + line
 * amount computation happen at entry-creation time, not deferred to invoicing (Section 6.1).
 */

function computeLineAmount(durationMinutes, rate) {
  return Math.round(((durationMinutes / 60) * rate + Number.EPSILON) * 100) / 100;
}

async function createManualTimeEntry({
  firmId,
  matterId,
  attorneyId,
  date,
  durationMinutes,
  clientFacingDescription,
  internalNote = '',
  actingUser,
}) {
  const matter = await Matter.findById(matterId);
  if (!matter) throw new Error('Matter not found');

  const { rate, source } = await resolveRate({
    firmId,
    attorneyId,
    matterId,
    practiceArea: matter.practiceArea,
  });

  // Section 6.1: flat-fee/contingency matters still log time for internal tracking but it
  // does not generate a per-hour charge on the invoice.
  const generatesCharge = matter.billingType === 'Hourly';
  const lineAmount = computeLineAmount(durationMinutes, rate);

  const entry = await TimeEntry.create({
    firm: firmId,
    matter: matterId,
    attorney: attorneyId,
    date,
    durationMinutes,
    clientFacingDescription,
    internalNote,
    rateApplied: rate,
    rateSource: source,
    lineAmount,
    generatesCharge,
    enteredVia: 'Manual',
  });

  await addTimelineEntry({
    firm: firmId,
    matter: matterId,
    type: 'TimeEntry',
    title: 'Time entry logged',
    description: clientFacingDescription,
    refModel: 'TimeEntry',
    refId: entry._id,
    actor: actingUser,
  });

  await logAction({
    firm: firmId,
    actingUser,
    actionType: 'TimeEntry',
    recordModel: 'TimeEntry',
    recordId: entry._id,
    description: `Logged ${durationMinutes}min on matter ${matterId} at ${source} rate $${rate}/hr.`,
  });

  return entry;
}

async function startTimer({ firmId, matterId, attorneyId, clientFacingDescription = '', internalNote = '' }) {
  // Section 6.2: multiple timers can run concurrently across different matters for the same
  // user - we only block two timers on the SAME matter+attorney (enforced by unique index).
  return Timer.create({
    firm: firmId,
    matter: matterId,
    attorney: attorneyId,
    startedAt: new Date(),
    clientFacingDescription,
    internalNote,
  });
}

async function stopTimer({ timerId, actingUser, clientFacingDescription, internalNote }) {
  const timer = await Timer.findById(timerId);
  if (!timer) throw new Error('Timer not found');

  const durationMinutes = Math.max(1, Math.round((Date.now() - timer.startedAt.getTime()) / 60000));

  const entry = await createManualTimeEntry({
    firmId: timer.firm,
    matterId: timer.matter,
    attorneyId: timer.attorney,
    date: timer.startedAt,
    durationMinutes,
    clientFacingDescription: clientFacingDescription || timer.clientFacingDescription || 'Time entry',
    internalNote: internalNote ?? timer.internalNote,
    actingUser,
  });
  entry.enteredVia = 'Timer';
  await entry.save();

  await Timer.deleteOne({ _id: timer._id });
  return entry;
}

module.exports = { createManualTimeEntry, startTimer, stopTimer, computeLineAmount };
