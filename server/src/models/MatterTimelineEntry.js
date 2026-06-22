const mongoose = require('mongoose');

/**
 * MatterTimelineEntry - Section 1.6 Matter Timeline (Logic)
 * All activity tied to a matter (notes, document uploads, status changes, calendar events,
 * communications) is logged chronologically. Entries are IMMUTABLE once created - edits
 * create a new timestamped entry rather than overwriting history. There is intentionally no
 * update route for this collection; see middleware/preventMutation.js applied in the route file.
 */
const matterTimelineEntrySchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
    matter: { type: mongoose.Schema.Types.ObjectId, ref: 'Matter', required: true },

    type: {
      type: String,
      enum: [
        'Note',
        'DocumentUpload',
        'StatusChange',
        'CalendarEvent',
        'ClientCommunication', // tag used for "last client contact" resolution (Section 1.7)
        'TimeEntry',
        'FixedCharge',
        'Invoice',
        'Payment',
        'ESignature',
        'PortalMessage',
      ],
      required: true,
    },

    // Whether this entry counts as a "client communication" for the summary block's
    // lastClientContact resolution (Section 1.7). Portal messages and tagged notes qualify.
    isClientCommunication: { type: Boolean, default: false },
    communicationMethod: { type: String, default: null }, // e.g. 'Portal Message', 'Phone Call'

    title: { type: String, required: true },
    description: { type: String, default: '' },

    // Polymorphic reference to the underlying record (Note, Document, CalendarEvent, etc.)
    refModel: { type: String, default: null },
    refId: { type: mongoose.Schema.Types.ObjectId, default: null },

    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // null if client-originated
    actorType: { type: String, enum: ['User', 'Client', 'System'], default: 'User' },
  },
  { timestamps: true } // createdAt acts as the immutable timeline timestamp
);

matterTimelineEntrySchema.index({ matter: 1, createdAt: -1 });
matterTimelineEntrySchema.index({ matter: 1, isClientCommunication: 1, createdAt: -1 });

module.exports = mongoose.model('MatterTimelineEntry', matterTimelineEntrySchema);
