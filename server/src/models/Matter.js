const mongoose = require('mongoose');

/**
 * Matter - Section 1.4 Matter Record, 1.5 Retainer Tracking, 1.7 Matter Summary View
 * One record per matter, linked to exactly one client (or multiple for joint matters, e.g.
 * divorce, co-defendants). Status is configurable per practice area with custom statuses
 * per firm. The `summary` block is a denormalized projection auto-recomputed whenever a
 * qualifying timeline event is logged (Section 1.7) - it must never be the source of truth,
 * only a cache derived from MatterTimelineEntry documents via matterSummaryService.
 */
const matterSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },

    name: { type: String, required: true, trim: true },
    practiceArea: { type: String, default: 'General' },

    // Multiple clients supported for joint matters (divorce, co-defendants)
    clients: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true }],

    responsibleAttorney: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    openDate: { type: Date, default: Date.now },
    closeDate: { type: Date, default: null },

    // Configurable per practice area; firm defines custom statuses. We store the raw string
    // value plus a reference to which status set was used, validated at the service layer
    // against Firm/MatterStatusSet config rather than a fixed enum (so firms can customize).
    status: { type: String, default: 'Intake' },

    // Section 6.1 - billing structure flag
    billingType: { type: String, enum: ['Hourly', 'FlatFee', 'Contingency'], default: 'Hourly' },

    // Section 6.1 - matter-level rate override (most specific level in rate resolution)
    matterRateOverride: { type: Number, default: null },

    // Section 1.5 Retainer Tracking
    retainer: {
      amountAgreed: { type: Number, default: 0 },
      collected: { type: Boolean, default: false },
      dateCollected: { type: Date, default: null },
      amountCollected: { type: Number, default: 0 }, // supports partial collection
    },

    // Section 9.1 - matter-level access restriction beyond base role
    restrictedAccessUserIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // Section 1.8 custom field values
    customFieldValues: { type: mongoose.Schema.Types.Mixed, default: {} },

    // Section 1.7 - denormalized summary block, recomputed by matterSummaryService
    // on every write that creates a MatterTimelineEntry for this matter.
    summary: {
      currentStatus: { type: String, default: 'Intake' },
      retainerCollectionStatus: { type: String, default: 'Not Collected' }, // Not Collected / Partially Collected / Collected
      lastActivityAt: { type: Date, default: null },
      nextDeadline: {
        eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'CalendarEvent', default: null },
        title: { type: String, default: null },
        dueDate: { type: Date, default: null },
      },
      lastClientContact: {
        at: { type: Date, default: null },
        method: { type: String, default: null }, // e.g. 'Portal Message', 'Note: Client Call'
      },
    },
  },
  { timestamps: true }
);

matterSchema.index({ firm: 1, status: 1 });
matterSchema.index({ firm: 1, responsibleAttorney: 1 });
matterSchema.index({ clients: 1 });

module.exports = mongoose.model('Matter', matterSchema);
