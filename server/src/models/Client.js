const mongoose = require('mongoose');

/**
 * Client - Section 1.2 Client Record
 * Created only at the point of conversion from a Lead (Section 1.3). A person/entity is never
 * a Client until that step occurs. A client can have multiple matters linked to a single
 * client record.
 */
const clientSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },

    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },

    // The Lead this Client originated from (every Client has exactly one, per Section 1.3)
    sourceLead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', required: true },

    // Section 1.2 - linked matters (past and active)
    matters: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Matter' }],

    // Section 1.8 custom field values
    customFieldValues: { type: mongoose.Schema.Types.Mixed, default: {} },

    // Section 7.1 - portal access is granted automatically at conversion
    portalAccess: {
      enabled: { type: Boolean, default: true },
      passwordHash: { type: String, default: null },
      lastLoginAt: { type: Date, default: null },
    },

    notesCount: { type: Number, default: 0 }, // denormalized convenience counter
  },
  { timestamps: true }
);

clientSchema.index({ firm: 1, lastName: 1, firstName: 1 });
clientSchema.index({ firm: 1, email: 1 });

module.exports = mongoose.model('Client', clientSchema);
