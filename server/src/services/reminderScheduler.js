const cron = require('node-cron');
const { fireDueReminders } = require('./reminderService');

/**
 * Starts a cron job that checks every minute for due DeadlineReminder docs and fires them.
 * In production this could run as a separate worker process; here it's wired into the same
 * Node process for simplicity (see src/index.js).
 */
function startReminderScheduler() {
  cron.schedule('* * * * *', async () => {
    try {
      const fired = await fireDueReminders();
      if (fired > 0) console.log(`[reminderScheduler] fired ${fired} reminder(s)`);
    } catch (err) {
      console.error('[reminderScheduler] error firing reminders:', err.message);
    }
  });
  console.log('[reminderScheduler] started (checks every minute)');
}

module.exports = { startReminderScheduler };
