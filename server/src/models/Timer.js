const mongoose = require('mongoose');

/**
 * Timer - supporting model for Section 6.2: "Multiple timers can run concurrently across
 * different matters for the same user." Each running timer is its own document; stopping
 * a timer finalizes it into a TimeEntry (via timeEntryService.stopTimer) and deletes the
 * Timer doc. Not part of the spec's named entities, but required to implement the
 * "running timer" input mode described there.
 */
const timerSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
    matter: { type: mongoose.Schema.Types.ObjectId, ref: 'Matter', required: true },
    attorney: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    startedAt: { type: Date, required: true, default: Date.now },
    clientFacingDescription: { type: String, default: '' },
    internalNote: { type: String, default: '' },
  },
  { timestamps: true }
);

// A user may have multiple timers, but not two for the exact same matter at once.
timerSchema.index({ attorney: 1, matter: 1 }, { unique: true });

module.exports = mongoose.model('Timer', timerSchema);
