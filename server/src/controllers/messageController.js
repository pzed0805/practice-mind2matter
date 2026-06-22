const asyncHandler = require('express-async-handler');
const { Message, MessageThread, Matter } = require('../models');
const { sendMessage, markThreadRead } = require('../services/messageService');

/** GET /api/matters/:matterId/messages - staff view of the thread */
const getMatterMessages = asyncHandler(async (req, res) => {
  const thread = await MessageThread.findOne({ matter: req.params.matterId });
  if (!thread) return res.json([]);
  const messages = await Message.find({ thread: thread._id }).populate('sentByUser', 'name').sort({ createdAt: 1 });

  await markThreadRead({ matterId: req.params.matterId, readerType: 'User' });

  res.json(messages);
});

/** POST /api/matters/:matterId/messages - staff sends to client */
const postMatterMessage = asyncHandler(async (req, res) => {
  const matter = await Matter.findById(req.params.matterId);
  if (!matter) {
    res.status(404);
    throw new Error('Matter not found.');
  }

  const message = await sendMessage({
    firmId: req.firmId,
    matterId: matter._id,
    clientId: matter.clients[0],
    senderType: 'User',
    senderUserId: req.user._id,
    body: req.body.body,
    attachmentDocumentIds: req.body.attachmentDocumentIds || [],
  });
  res.status(201).json(message);
});

module.exports = { getMatterMessages, postMatterMessage };
