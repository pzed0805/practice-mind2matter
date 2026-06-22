const asyncHandler = require('express-async-handler');
const { ESignatureRequest } = require('../models');
const { sendForSignature, recordSigningEvent, completeSigning } = require('../services/eSignatureService');

/** POST /api/esignature/send - Section 8.1, staff-side, for documents already attached to a matter */
const postSend = asyncHandler(async (req, res) => {
  const { matterId, sourceDocumentId, documentLabel, signerName, signerEmail } = req.body;
  const request = await sendForSignature({
    firmId: req.firmId,
    matterId,
    sourceDocumentId,
    documentLabel,
    purpose: 'GeneralDocument',
    signerName,
    signerEmail,
    sentBy: req.user._id,
  });
  res.status(201).json(request);
});

/** GET /api/esignature/sign/:token - PUBLIC, used by the signer to load the document for signing.
 * No staff/portal auth - the single-use token itself is the credential (Section 8.1/8.2). */
const getSigningSession = asyncHandler(async (req, res) => {
  const request = await ESignatureRequest.findOne({ signingToken: req.params.token }).select(
    '-completionCertificate.documentHash'
  );
  if (!request) {
    res.status(404);
    throw new Error('Invalid or expired signing link.');
  }
  if (request.status === 'Completed') {
    res.status(410);
    throw new Error('This document has already been signed.');
  }

  await recordSigningEvent({ signingToken: req.params.token, type: 'LinkOpened', ipAddress: req.ip });
  res.json(request);
});

/** POST /api/esignature/sign/:token/event - PUBLIC, logs page-view/field-completed steps as the signer progresses */
const postSigningEvent = asyncHandler(async (req, res) => {
  const { type, detail } = req.body;
  const allowed = ['PageViewed', 'FieldCompleted'];
  if (!allowed.includes(type)) {
    res.status(400);
    throw new Error(`Event type must be one of: ${allowed.join(', ')}`);
  }
  const request = await recordSigningEvent({ signingToken: req.params.token, type, detail, ipAddress: req.ip });
  res.json(request);
});

/** POST /api/esignature/sign/:token/complete - PUBLIC, finalizes signing.
 * conversionDetails is only used if this request's purpose=EngagementLetter (Section 1.3). */
const postCompleteSigning = asyncHandler(async (req, res) => {
  const { matterName, practiceArea, retainerAmountAgreed, billingType, responsibleAttorney } = req.body;

  // In a real deployment the signed document would come from a rendered PDF with the
  // signer's applied signature; here we accept an optional placeholder buffer.
  const signedFileBuffer = Buffer.from(`Signed document placeholder - ${new Date().toISOString()}`);

  const result = await completeSigning({
    signingToken: req.params.token,
    ipAddress: req.ip,
    signedFileBuffer,
    signedFileMimeType: 'application/pdf',
    uploadedFileName: null,
    conversionDetails: { matterName, practiceArea, retainerAmountAgreed, billingType, responsibleAttorney },
  });

  res.json({
    status: 'Completed',
    certificate: result.request.completionCertificate,
    convertedToClient: !!result.conversionResult,
    clientId: result.conversionResult?.client?._id || null,
    matterId: result.conversionResult?.matter?._id || result.request.matter || null,
  });
});

/** GET /api/esignature?matterId=&leadId= - staff view of requests + audit trail (Section 8.2) */
const listRequests = asyncHandler(async (req, res) => {
  const { matterId, leadId } = req.query;
  const query = { firm: req.firmId };
  if (matterId) query.matter = matterId;
  if (leadId) query.lead = leadId;
  const requests = await ESignatureRequest.find(query).sort({ createdAt: -1 });
  res.json(requests);
});

module.exports = { postSend, getSigningSession, postSigningEvent, postCompleteSigning, listRequests };
