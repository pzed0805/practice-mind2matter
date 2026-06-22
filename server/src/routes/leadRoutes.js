const express = require('express');
const {
  createLead,
  listLeads,
  getLead,
  updateLeadStatus,
  sendEngagementLetterHandler,
  markEngagementSignedManuallyHandler,
} = require('../controllers/leadController');
const { requireStaffAuth, requireAttorney } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireStaffAuth);

router.post('/', createLead);
router.get('/', listLeads);
router.get('/:id', getLead);
router.patch('/:id', updateLeadStatus);
router.post('/:id/send-engagement-letter', sendEngagementLetterHandler);
// Attorney-only: this is a legal attestation that a document was signed outside the system.
router.post('/:id/mark-engagement-signed-manually', requireAttorney, markEngagementSignedManuallyHandler);

module.exports = router;
