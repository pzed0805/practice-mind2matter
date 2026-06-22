const mongoose = require('mongoose');

/**
 * AuditLogEntry - Section 10 Activity & Audit Log
 * Every create, edit, status change, document upload/version, time entry, invoice action,
 * message, and login event is recorded with: acting user, timestamp, record affected,
 * description. Firm-wide and UNFILTERED (distinct from a matter's timeline, which is the
 * filtered, client-relevant view).
 *
 * APPEND-ONLY: no entry can be edited or deleted by ANY user, including firm administrators.
 * Enforced below by blocking update/delete at the schema/middleware level, in addition to
 * there being no PUT/DELETE route exposed for this collection (routes/auditLogRoutes.js).
 */
const auditLogEntrySchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },

    actingUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // null for client-portal or system actions
    actingClient: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
    actorType: { type: String, enum: ['User', 'Client', 'System'], default: 'User' },

    actionType: {
      type: String,
      enum: [
        'Create', 'Edit', 'StatusChange', 'DocumentUpload', 'DocumentVersion',
        'TimeEntry', 'InvoiceAction', 'Message', 'Login', 'PermissionChange',
        'Payment', 'ESignature', 'Other',
      ],
      required: true,
    },

    recordModel: { type: String, required: true }, // e.g. 'Matter', 'Invoice'
    recordId: { type: mongoose.Schema.Types.ObjectId, required: true },

    description: { type: String, required: true },

    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

auditLogEntrySchema.index({ firm: 1, createdAt: -1 });
auditLogEntrySchema.index({ firm: 1, actingUser: 1, createdAt: -1 });
auditLogEntrySchema.index({ firm: 1, recordModel: 1, recordId: 1, createdAt: -1 });
auditLogEntrySchema.index({ firm: 1, actionType: 1, createdAt: -1 });

// Hard append-only backstop at the model layer.
function blockMutation(next) {
  next(new Error('AuditLogEntry is append-only: entries cannot be edited or deleted.'));
}
auditLogEntrySchema.pre('findOneAndUpdate', blockMutation);
auditLogEntrySchema.pre('updateOne', blockMutation);
auditLogEntrySchema.pre('updateMany', blockMutation);
auditLogEntrySchema.pre('deleteOne', blockMutation);
auditLogEntrySchema.pre('deleteMany', blockMutation);
auditLogEntrySchema.pre('findOneAndDelete', blockMutation);

module.exports = mongoose.model('AuditLogEntry', auditLogEntrySchema);
