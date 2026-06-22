const mongoose = require('mongoose');

/**
 * MessageThread - Section 7.2 Messaging - Mechanics
 * Messaging is a two-way thread per MATTER, not per client - a client with multiple matters
 * has a separate message thread for each. One thread per matter, created lazily on first message.
 */
const messageThreadSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
    matter: { type: mongoose.Schema.Types.ObjectId, ref: 'Matter', required: true, unique: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  },
  { timestamps: true }
);

const MessageThread = mongoose.model('MessageThread', messageThreadSchema);

/**
 * Message - individual message within a MessageThread.
 * Delivery logic (Section 7.2): stored here as source of truth; sending also triggers an
 * email NOTIFICATION (short preview + link back into the app) handled by
 * notificationService.sendMessageNotification - the full body is never emailed.
 * Read-receipt logic: Delivered on creation, Read when the recipient opens the
 * matter/portal view containing it (set via messageService.markThreadRead).
 */
const messageSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
    thread: { type: mongoose.Schema.Types.ObjectId, ref: 'MessageThread', required: true },
    matter: { type: mongoose.Schema.Types.ObjectId, ref: 'Matter', required: true },

    senderType: { type: String, enum: ['User', 'Client'], required: true },
    sentByUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    sentByClient: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },

    body: { type: String, required: true },

    attachments: [
      {
        document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
        fileName: String,
      },
    ],

    status: { type: String, enum: ['Delivered', 'Read'], default: 'Delivered' },
    readAt: { type: Date, default: null },

    // Notification log, not the message itself - email is a notification channel only
    notificationSent: { type: Boolean, default: false },
    notificationSentAt: { type: Date, default: null },
  },
  { timestamps: true }
);

messageSchema.index({ thread: 1, createdAt: 1 });

const Message = mongoose.model('Message', messageSchema);

module.exports = { MessageThread, Message };
