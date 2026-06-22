const { MatterTimelineEntry, Matter } = require('../models');

/**
 * Matter Timeline & Summary service - Section 1.6 (immutable chronological log) and
 * Section 1.7 (auto-recomputed summary block).
 *
 * Every write elsewhere in the app that represents matter activity (note, document upload,
 * status change, calendar event, communication, time entry, fixed charge, invoice action,
 * payment, e-signature step, portal message) MUST call addTimelineEntry so:
 *   (a) the chronological timeline (1.6) stays complete and immutable, and
 *   (b) the matter.summary block (1.7) is recomputed from the qualifying event categories.
 *
 * 1.7 logic implemented here:
 *   - currentStatus: mirrors Matter.status directly (kept in sync on StatusChange entries)
 *   - retainerCollectionStatus: derived from Matter.retainer fields, recomputed on Payment/retainer events
 *   - lastActivityAt: timestamp of the most recent timeline entry of ANY type
 *   - nextUpcomingDeadline: nearest incomplete deadline CalendarEvent for the matter
 *   - lastClientContact: most recent timeline entry where isClientCommunication=true,
 *     "regardless of entry type" (could be a tagged Note, a PortalMessage, etc.)
 */

async function addTimelineEntry({
  firm,
  matter,
  type,
  title,
  description = '',
  refModel = null,
  refId = null,
  actor = null,
  actorType = 'User',
  isClientCommunication = false,
  communicationMethod = null,
}) {
  const entry = await MatterTimelineEntry.create({
    firm,
    matter,
    type,
    title,
    description,
    refModel,
    refId,
    actor,
    actorType,
    isClientCommunication,
    communicationMethod,
  });

  await recomputeSummary(matter);
  return entry;
}

async function recomputeSummary(matterId) {
  const matterDoc = await Matter.findById(matterId);
  if (!matterDoc) return null;

  // lastActivityAt: most recent timeline entry of any type
  const mostRecentEntry = await MatterTimelineEntry.findOne({ matter: matterId })
    .sort({ createdAt: -1 })
    .lean();

  // lastClientContact: most recent entry tagged as client communication
  const lastCommEntry = await MatterTimelineEntry.findOne({
    matter: matterId,
    isClientCommunication: true,
  })
    .sort({ createdAt: -1 })
    .lean();

  // nextUpcomingDeadline: nearest incomplete deadline CalendarEvent for this matter
  const { CalendarEvent } = require('../models');
  const nextDeadline = await CalendarEvent.findOne({
    matter: matterId,
    isDeadline: true,
    completed: false,
    startAt: { $gte: new Date() },
  })
    .sort({ startAt: 1 })
    .lean();

  // retainerCollectionStatus derived from Matter.retainer
  let retainerCollectionStatus = 'Not Collected';
  if (matterDoc.retainer.collected) {
    retainerCollectionStatus = 'Collected';
  } else if (matterDoc.retainer.amountCollected > 0) {
    retainerCollectionStatus = 'Partially Collected';
  }

  matterDoc.summary = {
    currentStatus: matterDoc.status,
    retainerCollectionStatus,
    lastActivityAt: mostRecentEntry ? mostRecentEntry.createdAt : matterDoc.summary?.lastActivityAt || null,
    nextDeadline: nextDeadline
      ? { eventId: nextDeadline._id, title: nextDeadline.title, dueDate: nextDeadline.startAt }
      : { eventId: null, title: null, dueDate: null },
    lastClientContact: lastCommEntry
      ? { at: lastCommEntry.createdAt, method: lastCommEntry.communicationMethod || lastCommEntry.title }
      : matterDoc.summary?.lastClientContact || { at: null, method: null },
  };

  await matterDoc.save();
  return matterDoc.summary;
}

module.exports = { addTimelineEntry, recomputeSummary };
