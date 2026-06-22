const mongoose = require('mongoose');

/**
 * Firm - Section 9.2 Firm Branding
 * Top-level tenant. Branding fields are applied to portal, invoices, and signing-link emails.
 */
const firmSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    logoUrl: { type: String, default: null },
    contactEmail: { type: String, trim: true },
    contactPhone: { type: String, trim: true },
    address: { type: String, trim: true },

    // Section 3.2 - default deadline reminder intervals (days before), firm-wide default
    defaultReminderIntervals: { type: [Number], default: [30, 14, 7, 1] },

    // Section 11 - configurable "no activity" trailing period for dashboard flagging
    inactivityThresholdDays: { type: Number, default: 14 },

    practiceAreas: { type: [String], default: ['General'] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Firm', firmSchema);
