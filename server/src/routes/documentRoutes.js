const express = require('express');
const { postUpload, listDocuments, listVersions, downloadVersion, shareDocument } = require('../controllers/documentController');
const { requireStaffAuth } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();
router.use(requireStaffAuth);

router.post('/upload', upload.single('file'), postUpload);
router.get('/', listDocuments);
router.get('/:id/versions', listVersions);
router.get('/versions/:versionId/download', downloadVersion);
router.post('/:id/share', shareDocument);

module.exports = router;
