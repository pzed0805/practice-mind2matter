const mongoose = require('mongoose');

/**
 * TimeEntry - Section 6.2 Time Entry
 * Manual entry or running timer. Multiple concurrent timers per user across different
 * matters are supported (Timer model handles the "currently running" state; a TimeEntry
 * is the finalized record once stopped or manually entered).
 *
 * Two distinct text fields: clientFacingDescription (shown to client on invoice/portal) and
 * internalNote (firm-only, NEVER shown to client - see invoiceService/portal serializers
 * which must omit internalNote whenever building client-facing payloads).
 *
 * rateApplied + lineAmount are computed AT ENTRY CREATION TIME (Section 6.1: "computed at
 * entry time, not deferred to invoicing") and are immutable snapshots thereafter.
 */
const timeEntrySchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
    matter: { type: mongoose.Schema.Types.ObjectId, ref: 'Matter', required: true },
    attorney: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    date: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, min: 1 },

    clientFacingDescription: { type: String, required: true },
    internalNote: { type: String, default: '' },

    // Snapshot of rate resolution at creation time (Section 6.1)
    rateApplied: { type: Number, required: true },
    rateSource: { type: String, enum: ['MatterOverride', 'PracticeAreaOverride', 'AttorneyDefault'], required: true },
    lineAmount: { type: Number, required: true }, // (durationMinutes/60) * rateApplied

    // On flat-fee/contingency matters, time is still logged for internal tracking but does
    // NOT generate a per-hour charge on the invoice (Section 6.1)
    generatesCharge: { type: Boolean, default: true },

    billingStatus: { type: String, enum: ['Unbilled', 'Invoiced'], default: 'Unbilled' },
    invoice: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', default: null },

    enteredVia: { type: String, enum: ['Manual', 'Timer'], default: 'Manual' },
  },
  { timestamps: true }
);

timeEntrySchema.index({ matter: 1, billingStatus: 1 });
timeEntrySchema.index({ attorney: 1, date: -1 });

module.exports = mongoose.model('TimeEntry', timeEntrySchema);
