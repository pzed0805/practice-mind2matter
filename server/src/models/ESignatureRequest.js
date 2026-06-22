const mongoose = require('mongoose');

/**
 * ESignatureRequest - Section 8.1/8.2 Sending for Signature, Verification & Audit Trail
 * Any document attached to a matter can be sent for signature. Generates a unique, single-
 * use signing link emailed to the signer (link is invalid for any other document/signer).
 * Every step is timestamped and logged in `auditTrail`. On completion, a certificate of
 * completion is generated and permanently attached - signed document + certificate cannot
 * be altered after generation (enforced: no update route once status=Completed).
 *
 * Note: this model also supports the Lead-to-Client conversion trigger (Section 1.3) - when
 * an engagement letter ESignatureRequest with purpose='EngagementLetter' completes, the
 * 'signature applied' event on a required signer is the system event that fires conversion.
 */
const eSignatureEventSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['LinkSent', 'LinkOpened', 'PageViewed', 'FieldCompleted', 'SignatureApplied', 'DocumentCompleted'],
      required: true,
    },
    at: { type: Date, default: Date.now },
    detail: { type: String, default: '' }, // e.g. page number, field name
    ipAddress: { type: String, default: null },
  },
  { _id: false }
);

const eSignatureRequestSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },

    matter: { type: mongoose.Schema.Types.ObjectId, ref: 'Matter', default: null },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null }, // for engagement letters sent pre-conversion

    sourceDocument: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', default: null }, // unsigned original, if from matter doc store
    documentLabel: { type: String, required: true }, // e.g. "Engagement Letter - Smith Family Trust"

    purpose: { type: String, enum: ['EngagementLetter', 'GeneralDocument'], default: 'GeneralDocument' },

    signerName: { type: String, required: true },
    signerEmail: { type: String, required: true, lowercase: true, trim: true },

    // Unique, single-use signing link token. Valid for this document+signer only.
    signingToken: { type: String, required: true, unique: true },
    tokenUsed: { type: Boolean, default: false },

    status: {
      type: String,
      enum: ['Sent', 'Opened', 'InProgress', 'Completed', 'Expired'],
      default: 'Sent',
    },

    auditTrail: { type: [eSignatureEventSchema], default: [] },

    // Populated on completion (Section 8.2)
    completionCertificate: {
      generatedAt: { type: Date, default: null },
      signerIp: { type: String, default: null },
      signerEmail: { type: String, default: null },
      documentHash: { type: String, default: null },
    },

    // Section 8.3 - completed signed doc files back into the matter's document store,
    // versioned against the unsigned original
    signedDocument: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', default: null },

    sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

eSignatureRequestSchema.index({ signingToken: 1 }, { unique: true });
eSignatureRequestSchema.index({ matter: 1 });
eSignatureRequestSchema.index({ lead: 1 });

module.exports = mongoose.model('ESignatureRequest', eSignatureRequestSchema);
