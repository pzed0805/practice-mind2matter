const asyncHandler = require('express-async-handler');
const { CalendarEvent } = require('../models');
const { scheduleRemindersForEvent, completeDeadline } = require('../services/reminderService');
const { addTimelineEntry } = require('../services/matterTimelineService');
const { logAction } = require('../services/auditLogService');

/** POST /api/calendar-events - Section 3.1/3.2 */
const createEvent = asyncHandler(async (req, res) => {
  const { matterId, title, description, startAt, endAt, attendees, isDeadline, reminderIntervalsDays, additionalReminderRecipients } = req.body;

  const event = await CalendarEvent.create({
    firm: req.firmId,
    matter: matterId || null,
    title,
    description,
    startAt,
    endAt,
    attendees: attendees || [],
    isDeadline: !!isDeadline,
    reminderIntervalsDays: reminderIntervalsDays || [],
    additionalReminderRecipients: additionalReminderRecipients || [],
    createdBy: req.user._id,
  });

  if (event.isDeadline) {
    await scheduleRemindersForEvent(event);
  }

  if (matterId) {
    await addTimelineEntry({
      firm: req.firmId,
      matter: matterId,
      type: 'CalendarEvent',
      title: isDeadline ? `Deadline set: ${title}` : `Calendar event: ${title}`,
      description: description || '',
      refModel: 'CalendarEvent',
      refId: event._id,
      actor: req.user._id,
    });
  }

  await logAction({
    firm: req.firmId,
    actingUser: req.user._id,
    actionType: 'Create',
    recordModel: 'CalendarEvent',
    recordId: event._id,
    description: `Calendar event "${title}" created${isDeadline ? ' (flagged as deadline)' : ''}.`,
  });

  res.status(201).json(event);
});

/** GET /api/calendar-events?matterId=&attorney=&from=&to= - Section 3.1 firm-wide/per-attorney views */
const listEvents = asyncHandler(async (req, res) => {
  const { matterId, attorney, from, to } = req.query;
  const query = { firm: req.firmId };
  if (matterId) query.matter = matterId;
  if (attorney) query.attendees = attorney;
  if (from || to) {
    query.startAt = {};
    if (from) query.startAt.$gte = new Date(from);
    if (to) query.startAt.$lte = new Date(to);
  }
  const events = await CalendarEvent.find(query).populate('matter', 'name').sort({ startAt: 1 });
  res.json(events);
});

/** PATCH /api/calendar-events/:id/complete - Section 3.2 retained, not deleted */
const completeEvent = asyncHandler(async (req, res) => {
  const event = await completeDeadline({ eventId: req.params.id, completedBy: req.user._id });
  res.json(event);
});

module.exports = { createEvent, listEvents, completeEvent };
