const mongoose = require('mongoose');

/**
 * Document - Section 5.1/5.2 Storage & Organization, Versioning Logic
 * Uploaded directly to a matter (or to a client record for non-matter documents). Each
 * Document represents a logical file at a folder location; DocumentVersion holds each
 * uploaded binary. Uploading a new file with the SAME NAME to the SAME LOCATION creates a
 * new version rather than overwriting - see documentService.uploadDocument which finds-or-
 * creates the parent Document by (matter/client, folderPath, fileName) before pushing a version.
 */
const documentSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },

    matter: { type: mongoose.Schema.Types.ObjectId, ref: 'Matter', default: null },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null }, // for non-matter documents

    fileName: { type: String, required: true }, // logical name, identity key for versioning
    folderPath: { type: String, default: '/' }, // e.g. '/Pleadings', '/Discovery'

    tags: { type: [String], default: [] }, // Section 5.1 - tagging independent of folder placement

    currentVersion: { type: Number, default: 1 },

    // Section 7.1 - sharing with client portal is an EXPLICIT per-document action, never default
    sharedWithClient: { type: Boolean, default: false },
    sharedAt: { type: Date, default: null },
    sharedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Set when this document is the signed output of an e-signature flow (Section 8.3),
    // versioned against the unsigned original
    isSignedDocument: { type: Boolean, default: false },
    eSignatureRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'ESignatureRequest', default: null },

    // If filed from a portal message attachment (Section 7.2)
    sourceMessageThread: { type: mongoose.Schema.Types.ObjectId, ref: 'MessageThread', default: null },
  },
  { timestamps: true }
);

documentSchema.index({ matter: 1, folderPath: 1, fileName: 1 }, { unique: false });
documentSchema.index({ client: 1 });
documentSchema.index({ firm: 1, tags: 1 });

const Document = mongoose.model('Document', documentSchema);

/**
 * DocumentVersion - one per upload. Section 5.2: "all prior versions remain accessible";
 * "version history displays uploader and timestamp for each version." Never overwritten/deleted.
 */
const documentVersionSchema = new mongoose.Schema(
  {
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    versionNumber: { type: Number, required: true },

    storagePath: { type: String, required: true }, // path on disk (or S3 key in production)
    mimeType: { type: String, default: 'application/octet-stream' },
    sizeBytes: { type: Number, default: 0 },

    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // null if system-filed (e.g. signed doc)
  },
  { timestamps: true }
);

documentVersionSchema.index({ document: 1, versionNumber: -1 });

const DocumentVersion = mongoose.model('DocumentVersion', documentVersionSchema);

module.exports = { Document, DocumentVersion };
