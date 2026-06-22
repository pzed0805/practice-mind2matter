const mongoose = require('mongoose');

/**
 * BillingRate - Section 6.1 Rate Setting & Assignment
 * Firms define rates at three possible levels: firm-wide default per attorney, an override
 * per practice area, and an override on an individual matter. Resolution: matter-level
 * override > practice-area rate > attorney's firm-wide default (see billingService.resolveRate).
 *
 * The firm-wide default lives on User.defaultHourlyRate (Section 6.1's "default rate per
 * attorney"). This collection holds the two override levels only, since they're scoped
 * combinations (attorney+practiceArea, or attorney+matter) rather than single values.
 *
 * Rate changes apply only to time entries created AFTER the change - past entries snapshot
 * their rate at creation time (TimeEntry.rateApplied) and are never recalculated retroactively.
 */
const billingRateSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
    attorney: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    level: { type: String, enum: ['PracticeArea', 'Matter'], required: true },

    practiceArea: { type: String, default: null }, // set when level=PracticeArea
    matter: { type: mongoose.Schema.Types.ObjectId, ref: 'Matter', default: null }, // set when level=Matter

    rate: { type: Number, required: true },

    effectiveFrom: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

billingRateSchema.index({ firm: 1, attorney: 1, level: 1, practiceArea: 1 });
billingRateSchema.index({ firm: 1, attorney: 1, level: 1, matter: 1 });

module.exports = mongoose.model('BillingRate', billingRateSchema);
