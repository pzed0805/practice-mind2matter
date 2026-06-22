const asyncHandler = require('express-async-handler');
const { Invoice } = require('../models');
const { generateDraftInvoice, editDraftInvoice, finalizeInvoice, addCreditAdjustment } = require('../services/invoiceService');

/** POST /api/invoices/generate-draft - Section 6.4 */
const postGenerateDraft = asyncHandler(async (req, res) => {
  const { matterId, periodStart, periodEnd, dueDate } = req.body;
  const invoice = await generateDraftInvoice({
    firmId: req.firmId,
    matterId,
    periodStart,
    periodEnd,
    dueDate,
    actingUser: req.user._id,
  });
  res.status(201).json(invoice);
});

/** PATCH /api/invoices/:id/edit-draft */
const patchEditDraft = asyncHandler(async (req, res) => {
  const { removeLineItemIds, addFixedFeeIds } = req.body;
  const invoice = await editDraftInvoice({
    invoiceId: req.params.id,
    removeLineItemIds: removeLineItemIds || [],
    addFixedFeeIds: addFixedFeeIds || [],
    actingUser: req.user._id,
  });
  res.json(invoice);
});

/** POST /api/invoices/:id/finalize */
const postFinalize = asyncHandler(async (req, res) => {
  const invoice = await finalizeInvoice({ invoiceId: req.params.id, dueDate: req.body.dueDate, actingUser: req.user._id });
  res.json(invoice);
});

/** POST /api/invoices/:id/credit-adjustment - Section 6.4 post-finalization changes */
const postCreditAdjustment = asyncHandler(async (req, res) => {
  const { amount, description } = req.body;
  const invoice = await addCreditAdjustment({ invoiceId: req.params.id, amount, description, actingUser: req.user._id });
  res.json(invoice);
});

/** GET /api/invoices?matterId=&clientId=&status= */
const listInvoices = asyncHandler(async (req, res) => {
  const { matterId, clientId, status } = req.query;
  const query = { firm: req.firmId };
  if (matterId) query.matter = matterId;
  if (clientId) query.client = clientId;
  if (status) query.status = status;
  const invoices = await Invoice.find(query).populate('matter', 'name').populate('client', 'firstName lastName').sort({ createdAt: -1 });
  res.json(invoices);
});

/** GET /api/invoices/:id */
const getInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findOne({ _id: req.params.id, firm: req.firmId })
    .populate('matter', 'name')
    .populate('client', 'firstName lastName email');
  if (!invoice) {
    res.status(404);
    throw new Error('Invoice not found.');
  }
  res.json(invoice);
});

module.exports = { postGenerateDraft, patchEditDraft, postFinalize, postCreditAdjustment, listInvoices, getInvoice };
