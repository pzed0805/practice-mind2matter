const asyncHandler = require('express-async-handler');
const fs = require('fs');
const { Document, DocumentVersion } = require('../models');
const { uploadDocumentVersion, shareDocumentWithClient } = require('../services/documentService');

/** POST /api/documents/upload - multipart upload, multer middleware attaches req.file */
const postUpload = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('No file uploaded.');
  }
  const { matterId, clientId, folderPath, tags } = req.body;

  const { document, version } = await uploadDocumentVersion({
    firmId: req.firmId,
    matterId: matterId || null,
    clientId: clientId || null,
    folderPath: folderPath || '/',
    fileName: req.file.originalname,
    fileBuffer: req.file.buffer,
    mimeType: req.file.mimetype,
    tags: tags ? tags.split(',').map((t) => t.trim()) : [],
    uploadedBy: req.user._id,
  });

  res.status(201).json({ document, version });
});

/** GET /api/documents?matterId=&clientId=&tag= - Section 5.1 cross-folder tag search */
const listDocuments = asyncHandler(async (req, res) => {
  const { matterId, clientId, tag, folderPath } = req.query;
  const query = { firm: req.firmId };
  if (matterId) query.matter = matterId;
  if (clientId) query.client = clientId;
  if (tag) query.tags = tag;
  if (folderPath) query.folderPath = folderPath;

  const documents = await Document.find(query).sort({ updatedAt: -1 });
  res.json(documents);
});

/** GET /api/documents/:id/versions - Section 5.2 version history */
const listVersions = asyncHandler(async (req, res) => {
  const versions = await DocumentVersion.find({ document: req.params.id })
    .populate('uploadedBy', 'name')
    .sort({ versionNumber: -1 });
  res.json(versions);
});

/** GET /api/documents/versions/:versionId/download - Section 5.3 preview/download */
const downloadVersion = asyncHandler(async (req, res) => {
  const version = await DocumentVersion.findById(req.params.versionId);
  if (!version || !fs.existsSync(version.storagePath)) {
    res.status(404);
    throw new Error('File not found.');
  }
  res.setHeader('Content-Type', version.mimeType);
  fs.createReadStream(version.storagePath).pipe(res);
});

/** POST /api/documents/:id/share - Section 7.1 explicit per-document sharing */
const shareDocument = asyncHandler(async (req, res) => {
  const document = await shareDocumentWithClient({ documentId: req.params.id, sharedBy: req.user._id });
  res.json(document);
});

module.exports = { postUpload, listDocuments, listVersions, downloadVersion, shareDocument };
