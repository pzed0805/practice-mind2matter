const express = require('express');
const { listAuditLog } = require('../controllers/auditLogController');
const { requireStaffAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireStaffAuth);

// GET only - no write routes exist for this resource anywhere (Section 10.2 append-only).
router.get('/', listAuditLog);

module.exports = router;
