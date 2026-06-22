const mongoose = require('mongoose');

/**
 * IntakeFormConfig - Section 2.1 Intake Form
 * Web-embeddable form, customizable per practice area (different field sets for, e.g.,
 * family law vs. estate planning vs. immigration).
 */
const intakeFormConfigSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
    practiceArea: { type: String, required: true },
    title: { type: String, default: 'New Client Intake' },

    // Field set for this practice area's form. `key` must correspond to a known intake field
    // or a CustomFieldDefinition.fieldKey scoped to Lead.
    fields: [
      {
        key: { type: String, required: true },
        label: { type: String, required: true },
        type: { type: String, enum: ['text', 'email', 'phone', 'textarea', 'select'], default: 'text' },
        required: { type: Boolean, default: false },
        options: { type: [String], default: [] },
      },
    ],

    active: { type: Boolean, default: true },
    publicSlug: { type: String, required: true, unique: true }, // used to build the embeddable URL
  },
  { timestamps: true }
);

const IntakeFormConfig = mongoose.model('IntakeFormConfig', intakeFormConfigSchema);

/**
 * IntakeSubmission - Section 2.2 Intake Logic
 * Submitted intake forms create a Lead record in a review queue - they do not create a
 * Client or Matter. This document records the raw submission; processing it creates the Lead.
 */
const intakeSubmissionSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
    formConfig: { type: mongoose.Schema.Types.ObjectId, ref: 'IntakeFormConfig', required: true },

    rawValues: { type: mongoose.Schema.Types.Mixed, required: true },

    // Set once reviewed (Section 2.2: accept / decline / flag for more info)
    reviewStatus: {
      type: String,
      enum: ['Pending', 'Accepted', 'Declined', 'FlaggedForInfo'],
      default: 'Pending',
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },

    resultingLead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null },
  },
  { timestamps: true }
);

const IntakeSubmission = mongoose.model('IntakeSubmission', intakeSubmissionSchema);

module.exports = { IntakeFormConfig, IntakeSubmission };
