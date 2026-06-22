const mongoose = require('mongoose');

/**
 * CalendarEvent - Section 3.1/3.2 Calendar & Deadlines
 * Events can be linked to a specific matter or stand alone. Any event can be flagged as a
 * deadline, with configurable reminder intervals each generating a separate notification.
 */
const calendarEventSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },

    matter: { type: mongoose.Schema.Types.ObjectId, ref: 'Matter', default: null }, // null = stand-alone (e.g. internal meeting)

    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },

    startAt: { type: Date, required: true },
    endAt: { type: Date, default: null },

    attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // Section 3.2 Deadline & Reminder Logic
    isDeadline: { type: Boolean, default: false },
    reminderIntervalsDays: { type: [Number], default: [] }, // e.g. [30, 14, 7, 1]
    additionalReminderRecipients: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // Deadlines marked complete are RETAINED with a completion timestamp, not deleted.
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

calendarEventSchema.index({ firm: 1, startAt: 1 });
calendarEventSchema.index({ matter: 1 });
calendarEventSchema.index({ firm: 1, isDeadline: 1, completed: 1, startAt: 1 });

const CalendarEvent = mongoose.model('CalendarEvent', calendarEventSchema);

/**
 * DeadlineReminder - one doc per (deadline, intervalDay) pair so each interval generates its
 * own, independently-firing notification (Section 3.2). Created when a deadline is set/updated;
 * consumed by a scheduled job (services/reminderScheduler.js).
 */
const deadlineReminderSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
    calendarEvent: { type: mongoose.Schema.Types.ObjectId, ref: 'CalendarEvent', required: true },
    intervalDays: { type: Number, required: true },
    fireAt: { type: Date, required: true },
    sent: { type: Boolean, default: false },
    sentAt: { type: Date, default: null },
    recipients: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

deadlineReminderSchema.index({ fireAt: 1, sent: 1 });

const DeadlineReminder = mongoose.model('DeadlineReminder', deadlineReminderSchema);

module.exports = { CalendarEvent, DeadlineReminder };
