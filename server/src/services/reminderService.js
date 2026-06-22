const { CalendarEvent, DeadlineReminder } = require('../models');
const { addTimelineEntry } = require('./matterTimelineService');

/**
 * Reminder service - Section 3.2 Deadline & Reminder Logic
 * "Deadlines support configurable reminder intervals (e.g., 30/14/7/1 days before), each
 * generating a separate notification." This creates one DeadlineReminder doc per interval
 * when a deadline is created/updated; reminderScheduler (cron) later finds due reminders and
 * "fires" them (simulated notification, same pattern as messageService).
 */
async function scheduleRemindersForEvent(calendarEvent) {
  // Clear any existing un-sent reminders for this event before regenerating (handles edits)
  await DeadlineReminder.deleteMany({ calendarEvent: calendarEvent._id, sent: false });

  if (!calendarEvent.isDeadline || !calendarEvent.reminderIntervalsDays?.length) return [];

  const recipients = [
    ...(calendarEvent.attendees?.length ? calendarEvent.attendees : []),
    ...(calendarEvent.additionalReminderRecipients || []),
  ];
  // Default to responsible recipient set: createdBy if nothing else specified
  const finalRecipients = recipients.length ? recipients : [calendarEvent.createdBy];

  const reminders = [];
  for (const days of calendarEvent.reminderIntervalsDays) {
    const fireAt = new Date(calendarEvent.startAt.getTime() - days * 24 * 60 * 60 * 1000);
    reminders.push({
      firm: calendarEvent.firm,
      calendarEvent: calendarEvent._id,
      intervalDays: days,
      fireAt,
      recipients: finalRecipients,
    });
  }

  return DeadlineReminder.insertMany(reminders);
}

/** Called by the scheduled job (services/reminderScheduler.js) to fire due reminders. */
async function fireDueReminders() {
  const due = await DeadlineReminder.find({ sent: false, fireAt: { $lte: new Date() } }).populate('calendarEvent');

  let fired = 0;
  for (const reminder of due) {
    if (!reminder.calendarEvent || reminder.calendarEvent.completed) {
      // Deadline was completed/removed - mark sent so it stops being picked up, but don't notify.
      reminder.sent = true;
      reminder.sentAt = new Date();
      await reminder.save();
      continue;
    }

    console.log(
      `[notification:simulated-email] Deadline reminder (${reminder.intervalDays}d): "${reminder.calendarEvent.title}" due ${reminder.calendarEvent.startAt.toISOString()}`
    );

    reminder.sent = true;
    reminder.sentAt = new Date();
    await reminder.save();
    fired += 1;
  }

  return fired;
}

/** Section 3.2: deadlines marked complete are RETAINED on the matter timeline with a
 * completion timestamp, not deleted. */
async function completeDeadline({ eventId, completedBy }) {
  const event = await CalendarEvent.findById(eventId);
  if (!event) throw new Error('Calendar event not found');
  if (!event.isDeadline) throw new Error('This event is not flagged as a deadline.');

  event.completed = true;
  event.completedAt = new Date();
  event.completedBy = completedBy;
  await event.save();

  if (event.matter) {
    await addTimelineEntry({
      firm: event.firm,
      matter: event.matter,
      type: 'CalendarEvent',
      title: `Deadline completed: ${event.title}`,
      description: `Marked complete.`,
      refModel: 'CalendarEvent',
      refId: event._id,
      actor: completedBy,
    });
  }

  return event;
}

module.exports = { scheduleRemindersForEvent, fireDueReminders, completeDeadline };
