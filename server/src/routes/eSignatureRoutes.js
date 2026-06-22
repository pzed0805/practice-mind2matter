const express = require('express');
const {
  postSend,
  getSigningSession,
  postSigningEvent,
  postCompleteSigning,
  listRequests,
} = require('../controllers/eSignatureController');
const { requireStaffAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// PUBLIC routes - the signer authenticates via the single-use token itself (Section 8.1/8.2),
// not a staff/portal session, since the signer may be signing an engagement letter before
// they even have portal access (pre-conversion, Section 1.3).
router.get('/sign/:token', getSigningSession);
router.post('/sign/:token/event', postSigningEvent);
router.post('/sign/:token/complete', postCompleteSigning);

// Staff-authenticated routes
router.post('/send', requireStaffAuth, postSend);
router.get('/', requireStaffAuth, listRequests);

module.exports = router;
