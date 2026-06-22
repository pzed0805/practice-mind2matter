const express = require('express');
const {
  listMatters,
  getMatter,
  getMatterTimeline,
  updateMatterStatus,
  updateMatter,
  markRetainerCollected,
} = require('../controllers/matterController');
const { getMatterMessages, postMatterMessage } = require('../controllers/messageController');
const { requireStaffAuth } = require('../middleware/authMiddleware');
const { requireMatterAccess } = require('../middleware/matterAccessMiddleware');

const router = express.Router();
router.use(requireStaffAuth);

// No POST / here - Matters originate only via Lead-to-Client conversion (Section 1.3).
router.get('/', listMatters);
router.get('/:id', requireMatterAccess, getMatter);
router.get('/:id/timeline', requireMatterAccess, getMatterTimeline);
router.patch('/:id/status', requireMatterAccess, updateMatterStatus);
router.patch('/:id', requireMatterAccess, updateMatter);
router.patch('/:id/retainer', requireMatterAccess, markRetainerCollected);

router.get('/:matterId/messages', requireMatterAccess, getMatterMessages);
router.post('/:matterId/messages', requireMatterAccess, postMatterMessage);

module.exports = router;
