const express = require('express');
const { setPortalPassword, portalLogin, getPortalMe } = require('../controllers/portalAuthController');
const {
  getPortalDocuments,
  getPortalInvoices,
  getPortalMessages,
  postPortalMessage,
  postPortalPayment,
  getPortalMatter,
} = require('../controllers/portalController');
const { requirePortalAuth, requirePortalMatterOwnership } = require('../middleware/portalAuthMiddleware');

const router = express.Router();

// Auth (public, but set-password should really be invite-token gated in production)
router.post('/auth/set-password', setPortalPassword);
router.post('/auth/login', portalLogin);
router.get('/auth/me', requirePortalAuth, getPortalMe);

// Matter-scoped portal data - every route below double-checks matter ownership
// (Section 7.1: "a client cannot see any other client's data under any condition")
router.get('/matters/:matterId', requirePortalAuth, requirePortalMatterOwnership, getPortalMatter);
router.get('/matters/:matterId/documents', requirePortalAuth, requirePortalMatterOwnership, getPortalDocuments);
router.get('/matters/:matterId/invoices', requirePortalAuth, requirePortalMatterOwnership, getPortalInvoices);
router.get('/matters/:matterId/messages', requirePortalAuth, requirePortalMatterOwnership, getPortalMessages);
router.post('/matters/:matterId/messages', requirePortalAuth, requirePortalMatterOwnership, postPortalMessage);
router.post('/matters/:matterId/payments', requirePortalAuth, requirePortalMatterOwnership, postPortalPayment);

module.exports = router;
