const asyncHandler = require('express-async-handler');
const { Document, Invoice, Message, MessageThread } = require('../models');
const { sendMessage, markThreadRead } = require('../services/messageService');
const { processClientPortalPayment } = require('../services/paymentService');

/**
 * Portal controller - everything here runs behind requirePortalAuth +
 * requirePortalMatterOwnership (Section 7.1: client cannot see any other client's data).
 */

/** GET /api/portal/matters/:matterId/documents - only explicitly shared documents (Section 7.1) */
const getPortalDocuments = asyncHandler(async (req, res) => {
  const documents = await Document.find({ matter: req.matter._id, sharedWithClient: true }).sort({ updatedAt: -1 });
  res.json(documents);
});

/** GET /api/portal/matters/:matterId/invoices - Draft excluded (Section 7.3) */
const getPortalInvoices = asyncHandler(async (req, res) => {
  const invoices = await Invoice.find({ matter: req.matter._id, status: { $ne: 'Draft' } }).sort({ createdAt: -1 });
  res.json(invoices);
});

/** GET /api/portal/matters/:matterId/messages */
const getPortalMessages = asyncHandler(async (req, res) => {
  const thread = await MessageThread.findOne({ matter: req.matter._id });
  if (!thread) return res.json([]);
  const messages = await Message.find({ thread: thread._id }).sort({ createdAt: 1 });

  await markThreadRead({ matterId: req.matter._id, readerType: 'Client' });

  res.json(messages);
});

/** POST /api/portal/matters/:matterId/messages */
const postPortalMessage = asyncHandler(async (req, res) => {
  const message = await sendMessage({
    firmId: req.firmId,
    matterId: req.matter._id,
    clientId: req.client._id,
    senderType: 'Client',
    senderClientId: req.client._id,
    body: req.body.body,
    attachmentDocumentIds: req.body.attachmentDocumentIds || [],
  });
  res.status(201).json(message);
});

/** POST /api/portal/matters/:matterId/payments - Section 7.3 simulated Stripe payment */
const postPortalPayment = asyncHandler(async (req, res) => {
  const { amount, paymentType, invoiceId, simulateOutcome } = req.body;

  if (paymentType === 'InvoicePayment') {
    const invoice = await Invoice.findOne({ _id: invoiceId, matter: req.matter._id });
    if (!invoice || invoice.status === 'Draft') {
      res.status(404);
      throw new Error('Invoice not found or not yet available for payment.');
    }
  }

  const payment = await processClientPortalPayment({
    firmId: req.firmId,
    matterId: req.matter._id,
    clientId: req.client._id,
    amount,
    paymentType,
    invoiceId: paymentType === 'InvoicePayment' ? invoiceId : null,
    simulateOutcome: simulateOutcome || 'Succeeded',
  });

  res.status(201).json(payment);
});

/** GET /api/portal/matters/:matterId - status, summary for the client view */
const getPortalMatter = asyncHandler(async (req, res) => {
  res.json({
    id: req.matter._id,
    name: req.matter.name,
    status: req.matter.status,
    summary: req.matter.summary,
    openDate: req.matter.openDate,
  });
});

module.exports = {
  getPortalDocuments,
  getPortalInvoices,
  getPortalMessages,
  postPortalMessage,
  postPortalPayment,
  getPortalMatter,
};
