const multer = require('multer');

// In-memory storage; documentService writes the buffer to disk itself (so it can control
// the versioned file-naming scheme). Fine for the file sizes typical of legal documents;
// swap to multer.diskStorage or direct-to-S3 streaming for very large files in production.
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

module.exports = upload;
