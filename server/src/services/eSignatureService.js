const crypto = require('crypto');
const { ESignatureRequest, Document } = require('../models');
const { addTimelineEntry } = require('./matterTimelineService');
const { logAction } = require('./auditLogService');
const { convertLeadToClient } = require('./leadConversionService');

/**
 * E-Signature service - Section 8 E-Signature
 *
 * 8.1 Sending for Signature: generates a unique, single-use signing link tied to one
 * document+signer pair (signingToken). 8.2 Verification & Audit Trail: every step
 * (link sent, opened, page viewed, field completed, signature applied, document completed)
 * is timestamped and logged into auditTrail; signer IP captured at signing; completion
 * generates an immutable certificate. 8.3 Filing Logic: completed signed documents file back
 * into the originating matter's document store, versioned against the unsigned original.
 *
 * This module is also the SECOND of the two call sites allowed to trigger Lead-to-Client
 * conversion (Section 1.3) - completeSigning() calls leadConversionService.convertLeadToClient
 * when the completed request's purpose is 'EngagementLetter' and it's linked to a Lead.
 */

function generateSigningToken() {
  return crypto.randomBytes(24).toString('hex');
}

function hashDocument(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

async function sendForSignature({
  firmId,
  matterId = null,
  leadId = null,
  sourceDocumentId = null,
  documentLabel,
  purpose = 'GeneralDocument',
  signerName,
  signerEmail,
  sentBy,
}) {
  const signingToken = generateSigningToken();

  const request = await ESignatureRequest.create({
    firm: firmId,
    matter: matterId,
    lead: leadId,
    sourceDocument: sourceDocumentId,
    documentLabel,
    purpose,
    signerName,
    signerEmail,
    signingToken,
    status: 'Sent',
    auditTrail: [{ type: 'LinkSent', at: new Date(), detail: `Sent to ${signerEmail}` }],
    sentBy,
  });

  if (matterId) {
    await addTimelineEntry({
      firm: firmId,
      matter: matterId,
      type: 'ESignature',
      title: `Sent for signature: ${documentLabel}`,
      description: `Signing link emailed to ${signerEmail}.`,
      refModel: 'ESignatureRequest',
      refId: request._id,
      actor: sentBy,
      isClientCommunication: true,
      communicationMethod: 'E-Signature Request',
    });
  }

  await logAction({
    firm: firmId,
    actingUser: sentBy,
    actionType: 'ESignature',
    recordModel: 'ESignatureRequest',
    recordId: request._id,
    description: `E-signature request sent for "${documentLabel}" to ${signerEmail}.`,
  });

  // NOTE: actual email delivery is out of scope (modeled). In production, plug into
  // notificationService here using request.signingToken to build the single-use link:
  // `${APP_BASE_URL}/sign/${signingToken}`
  return request;
}

async function recordSigningEvent({ signingToken, type, detail = '', ipAddress = null }) {
  const request = await ESignatureRequest.findOne({ signingToken });
  if (!request) throw new Error('Invalid or expired signing link.');
  if (request.tokenUsed && type !== 'DocumentCompleted') {
    throw new Error('This signing link has already been used to complete signing.');
  }

  request.auditTrail.push({ type, at: new Date(), detail, ipAddress });

  if (type === 'LinkOpened' && request.status === 'Sent') request.status = 'Opened';
  if (['PageViewed', 'FieldCompleted'].includes(type) && request.status !== 'Completed') {
    request.status = 'InProgress';
  }

  await request.save();
  return request;
}

/**
 * Finalizes signing: generates the completion certificate, marks the token used, files the
 * signed document (versioned against the unsigned original per 8.3), and - if this was an
 * EngagementLetter tied to a Lead - triggers Lead-to-Client conversion (Section 1.3).
 */
async function completeSigning({ signingToken, ipAddress, signedFileBuffer, signedFileMimeType, uploadedFileName, conversionDetails = {} }) {
  const request = await ESignatureRequest.findOne({ signingToken });
  if (!request) throw new Error('Invalid or expired signing link.');
  if (request.status === 'Completed') throw new Error('This document has already been signed.');

  const documentHash = signedFileBuffer ? hashDocument(signedFileBuffer) : null;
  const now = new Date();

  request.auditTrail.push({ type: 'SignatureApplied', at: now, ipAddress });
  request.auditTrail.push({ type: 'DocumentCompleted', at: now, ipAddress });
  request.status = 'Completed';
  request.tokenUsed = true;
  request.completionCertificate = {
    generatedAt: now,
    signerIp: ipAddress,
    signerEmail: request.signerEmail,
    documentHash,
  };

  // 8.3 Filing Logic: file the signed document back into the matter's document store,
  // versioned against the unsigned original. If there's no matter yet (engagement letter
  // signed pre-conversion), filing happens AFTER conversion creates the matter, below.
  let signedDocument = null;
  const targetMatterId = request.matter; // may be null for pre-conversion engagement letters

  if (targetMatterId) {
    signedDocument = await fileSignedDocument({
      firmId: request.firm,
      matterId: targetMatterId,
      sourceDocumentId: request.sourceDocument,
      documentLabel: request.documentLabel,
      fileBuffer: signedFileBuffer,
      mimeType: signedFileMimeType,
      fileName: uploadedFileName || `${request.documentLabel} (Signed).pdf`,
      eSignatureRequestId: request._id,
    });
    request.signedDocument = signedDocument._id;
  }

  await request.save();

  await logAction({
    firm: request.firm,
    actorType: 'System',
    actionType: 'ESignature',
    recordModel: 'ESignatureRequest',
    recordId: request._id,
    description: `Signing completed for "${request.documentLabel}" by ${request.signerEmail}. Certificate generated.`,
  });

  let conversionResult = null;

  // Section 1.3 trigger #1: engagement letter completion fires Lead-to-Client conversion.
  if (request.purpose === 'EngagementLetter' && request.lead) {
    conversionResult = await convertLeadToClient({
      leadId: request.lead,
      matterName: conversionDetails.matterName,
      practiceArea: conversionDetails.practiceArea,
      responsibleAttorney: conversionDetails.responsibleAttorney,
      retainerAmountAgreed: conversionDetails.retainerAmountAgreed || 0,
      billingType: conversionDetails.billingType || 'Hourly',
      triggeringESignatureRequestId: request._id,
      actingUser: null, // system-triggered by the signature event itself
    });

    // Now that the Matter exists, file the signed engagement letter into its document store.
    if (!targetMatterId) {
      signedDocument = await fileSignedDocument({
        firmId: request.firm,
        matterId: conversionResult.matter._id,
        sourceDocumentId: null,
        documentLabel: request.documentLabel,
        fileBuffer: signedFileBuffer,
        mimeType: signedFileMimeType,
        fileName: uploadedFileName || `${request.documentLabel} (Signed).pdf`,
        eSignatureRequestId: request._id,
      });
      request.matter = conversionResult.matter._id;
      request.signedDocument = signedDocument._id;
      await request.save();
    }
  } else if (targetMatterId) {
    await addTimelineEntry({
      firm: request.firm,
      matter: targetMatterId,
      type: 'ESignature',
      title: `Document signed: ${request.documentLabel}`,
      description: `Signed by ${request.signerEmail}. Certificate of completion attached.`,
      refModel: 'ESignatureRequest',
      refId: request._id,
      isClientCommunication: true,
      communicationMethod: 'E-Signature Completed',
    });
  }

  return { request, signedDocument, conversionResult };
}

/**
 * Files a signed document into Document/DocumentVersion, versioned against the unsigned
 * original if one was supplied (Section 8.3). Storage write itself is delegated to
 * documentService to avoid duplicating versioning logic.
 */
async function fileSignedDocument({ firmId, matterId, sourceDocumentId, documentLabel, fileBuffer, mimeType, fileName, eSignatureRequestId }) {
  const documentService = require('./documentService');

  let folderPath = '/Signed Documents';
  let targetFileName = fileName;

  if (sourceDocumentId) {
    const original = await Document.findById(sourceDocumentId);
    if (original) {
      folderPath = original.folderPath;
      targetFileName = original.fileName; // SAME name+location => new version, not overwrite
    }
  }

  const { document } = await documentService.uploadDocumentVersion({
    firmId,
    matterId,
    folderPath,
    fileName: targetFileName,
    fileBuffer: fileBuffer || Buffer.from(''),
    mimeType: mimeType || 'application/pdf',
    uploadedBy: null, // system-filed
  });

  document.isSignedDocument = true;
  document.eSignatureRequest = eSignatureRequestId;
  await document.save();

  return document;
}

module.exports = { sendForSignature, recordSigningEvent, completeSigning, generateSigningToken };
