const mongoose = require('mongoose');

/**
 * Lead - Section 1.1 Lead Record
 * A Lead is a distinct record type, separate from Client. Every accepted intake submission
 * creates a Lead, not a Client. A Lead has no matter, no billing, and no portal access until
 * conversion (Section 1.3). Leads marked Declined/Lost are retained (never deleted) to
 * preserve pipeline reporting and conflict-check history (Section 2.2).
 */
const leadSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },

    // Contact info
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },

    practiceArea: { type: String, default: 'General' },
    matterDescription: { type: String, default: '' },

    // For conflict checking (Section 2.2)
    opposingParties: { type: [String], default: [] },

    referralSource: { type: String, default: '' },

    status: {
      type: String,
      enum: ['New', 'Contacted', 'Engagement Sent', 'Converted', 'Declined', 'Lost'],
      default: 'New',
    },

    // Set true if intake's automated conflict check found a name match against firm history
    conflictFlag: { type: Boolean, default: false },
    conflictDetails: { type: [String], default: [] },

    // Populated once an engagement letter / retainer agreement is sent for signature (Section 2.2)
    engagementESignatureRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ESignatureRequest',
      default: null,
    },

    // Populated at conversion (Section 1.3) - never set before that event fires
    convertedClient: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
    convertedMatter: { type: mongoose.Schema.Types.ObjectId, ref: 'Matter', default: null },
    convertedAt: { type: Date, default: null },

    responsibleAttorney: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Section 1.8 - first-class custom field values, keyed by CustomFieldDefinition.fieldKey
    customFieldValues: { type: mongoose.Schema.Types.Mixed, default: {} },

    // origin of the lead record
    source: { type: String, enum: ['IntakeForm', 'Manual'], default: 'Manual' },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

leadSchema.index({ firm: 1, status: 1 });
leadSchema.index({ firm: 1, lastName: 1, firstName: 1 });
leadSchema.index({ firm: 1, opposingParties: 1 });

// System-enforced guard (Section 1.3): a Lead can never directly reference billing/time/matter
// records except via the convertedMatter pointer set at conversion. There is intentionally no
// field here for "matter" pre-conversion - this is the data-layer half of the enforcement; the
// route/service layer (leadService.convertLeadToClient) is the other half.

module.exports = mongoose.model('Lead', leadSchema);
