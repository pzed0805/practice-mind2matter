const express = require('express');
const {
  postGenerateDraft,
  patchEditDraft,
  postFinalize,
  postCreditAdjustment,
  listInvoices,
  getInvoice,
} = require('../controllers/invoiceController');
const { requireStaffAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireStaffAuth);

router.post('/generate-draft', postGenerateDraft);
router.get('/', listInvoices);
router.get('/:id', getInvoice);
router.patch('/:id/edit-draft', patchEditDraft);
router.post('/:id/finalize', postFinalize);
router.post('/:id/credit-adjustment', postCreditAdjustment);

module.exports = router;
