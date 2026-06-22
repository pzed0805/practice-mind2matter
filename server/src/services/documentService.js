const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { Document, DocumentVersion } = require('../models');
const { addTimelineEntry } = require('./matterTimelineService');
const { logAction } = require('./auditLogService');

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/**
 * Document service - Section 5.1/5.2 Storage & Organization, Versioning Logic
 * "Uploading a new file with the same name to the same location creates a new version
 * rather than overwriting; all prior versions remain accessible." This is the single
 * write path for all document uploads (manual uploads AND system-filed signed documents
 * from eSignatureService) so the find-or-create-by-identity rule is enforced everywhere.
 */
async function uploadDocumentVersion({
  firmId,
  matterId = null,
  clientId = null,
  folderPath = '/',
  fileName,
  fileBuffer,
  mimeType,
  tags = [],
  uploadedBy = null,
}) {
  ensureUploadDir();

  // Identity = (matter or client) + folderPath + fileName. Same identity => new version.
  const query = { firm: firmId, folderPath, fileName };
  if (matterId) query.matter = matterId;
  if (clientId) query.client = clientId;

  let document = await Document.findOne(query);

  if (!document) {
    document = await Document.create({
      firm: firmId,
      matter: matterId,
      client: clientId,
      fileName,
      folderPath,
      tags,
      currentVersion: 0,
    });
  }

  const versionNumber = document.currentVersion + 1;
  const storedFileName = `${uuidv4()}_${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storagePath = path.join(UPLOAD_DIR, storedFileName);
  fs.writeFileSync(storagePath, fileBuffer);

  const version = await DocumentVersion.create({
    document: document._id,
    versionNumber,
    storagePath,
    mimeType,
    sizeBytes: fileBuffer.length,
    uploadedBy,
  });

  document.currentVersion = versionNumber;
  await document.save();

  if (matterId) {
    await addTimelineEntry({
      firm: firmId,
      matter: matterId,
      type: 'DocumentUpload',
      title: versionNumber === 1 ? `Document uploaded: ${fileName}` : `New version uploaded: ${fileName} (v${versionNumber})`,
      description: `Filed in ${folderPath}`,
      refModel: 'Document',
      refId: document._id,
      actor: uploadedBy,
    });
  }

  await logAction({
    firm: firmId,
    actingUser: uploadedBy,
    actorType: uploadedBy ? 'User' : 'System',
    actionType: versionNumber === 1 ? 'DocumentUpload' : 'DocumentVersion',
    recordModel: 'Document',
    recordId: document._id,
    description: `${fileName} uploaded as version ${versionNumber} to ${folderPath}.`,
  });

  return { document, version };
}

/** Section 7.1: sharing with the client portal is an explicit per-document action. */
async function shareDocumentWithClient({ documentId, sharedBy }) {
  const document = await Document.findById(documentId);
  if (!document) throw new Error('Document not found');
  document.sharedWithClient = true;
  document.sharedAt = new Date();
  document.sharedBy = sharedBy;
  await document.save();

  await logAction({
    firm: document.firm,
    actingUser: sharedBy,
    actionType: 'Edit',
    recordModel: 'Document',
    recordId: document._id,
    description: `Document "${document.fileName}" shared with client portal.`,
  });

  return document;
}

module.exports = { uploadDocumentVersion, shareDocumentWithClient, ensureUploadDir };
