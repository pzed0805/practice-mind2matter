const { MessageThread, Message, Document } = require('../models');
const { addTimelineEntry } = require('./matterTimelineService');
const { logAction } = require('./auditLogService');

/**
 * Messaging service - Section 7.2 Messaging - Mechanics
 * Two-way thread PER MATTER (not per client). Delivery: stored as source of truth; sending
 * triggers an email NOTIFICATION (short preview + link), never the full body - that
 * simulated notification is logged on the Message itself (notificationSent/notificationSentAt)
 * via sendNotification() below, standing in for a real email send.
 * Every message is appended to the matter timeline (Section 1.6) as a timestamped entry.
 * Read-receipt: Delivered on creation, Read when the recipient opens the matter/portal view
 * (markThreadRead). Attachments sent on a message are also filed into the document store,
 * tagged by the thread (Section 7.2 last bullet) - handled by documentService at the route
 * layer before this function is called with the resulting Document ids.
 */

async function getOrCreateThread({ firmId, matterId, clientId }) {
  let thread = await MessageThread.findOne({ matter: matterId });
  if (!thread) {
    thread = await MessageThread.create({ firm: firmId, matter: matterId, client: clientId });
  }
  return thread;
}

function buildNotificationPreview(body) {
  return body.length > 120 ? `${body.slice(0, 120)}…` : body;
}

// Simulated email notification - logs a preview + portal link rather than sending real email.
function sendNotification({ recipientLabel, preview, matterId }) {
  console.log(
    `[notification:simulated-email] To: ${recipientLabel} | "${preview}" | Link: /matters/${matterId}/messages`
  );
  return true;
}

async function sendMessage({ firmId, matterId, clientId, senderType, senderUserId = null, senderClientId = null, body, attachmentDocumentIds = [] }) {
  const thread = await getOrCreateThread({ firmId, matterId, clientId });

  const attachments = [];
  for (const docId of attachmentDocumentIds) {
    const doc = await Document.findById(docId);
    if (doc) attachments.push({ document: doc._id, fileName: doc.fileName });
  }

  const message = await Message.create({
    firm: firmId,
    thread: thread._id,
    matter: matterId,
    senderType,
    sentByUser: senderType === 'User' ? senderUserId : null,
    sentByClient: senderType === 'Client' ? senderClientId : null,
    body,
    attachments,
    status: 'Delivered',
  });

  // Email is a notification channel only - preview + link, not the full body.
  const recipientLabel = senderType === 'User' ? 'client portal user' : 'matter responsible attorney';
  sendNotification({ recipientLabel, preview: buildNotificationPreview(body), matterId });
  message.notificationSent = true;
  message.notificationSentAt = new Date();
  await message.save();

  await addTimelineEntry({
    firm: firmId,
    matter: matterId,
    type: 'PortalMessage',
    title: senderType === 'Client' ? 'Message from client' : 'Message sent to client',
    description: body.length > 200 ? `${body.slice(0, 200)}…` : body,
    refModel: 'Message',
    refId: message._id,
    actor: senderType === 'User' ? senderUserId : null,
    actorType: senderType,
    isClientCommunication: true,
    communicationMethod: 'Portal Message',
  });

  await logAction({
    firm: firmId,
    actingUser: senderType === 'User' ? senderUserId : null,
    actingClient: senderType === 'Client' ? senderClientId : null,
    actorType: senderType,
    actionType: 'Message',
    recordModel: 'Message',
    recordId: message._id,
    description: `Message sent on matter ${matterId} thread.`,
  });

  return message;
}

/** Read-receipt: marks all undelivered-to-read messages in a thread as Read when the
 * recipient opens the matter/portal view. `readerType` is whichever side is now viewing -
 * we only flip messages that were sent by the OTHER side (you don't "read" your own sends). */
async function markThreadRead({ matterId, readerType }) {
  const thread = await MessageThread.findOne({ matter: matterId });
  if (!thread) return { modifiedCount: 0 };

  const otherSenderType = readerType === 'User' ? 'Client' : 'User';

  const result = await Message.updateMany(
    { thread: thread._id, senderType: otherSenderType, status: 'Delivered' },
    { $set: { status: 'Read', readAt: new Date() } }
  );

  return result;
}

module.exports = { getOrCreateThread, sendMessage, markThreadRead };
