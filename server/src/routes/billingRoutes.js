const express = require('express');
const {
  setBillingRate,
  setAttorneyDefaultRate,
  listBillingRates,
  postTimeEntry,
  listTimeEntries,
  postStartTimer,
  listActiveTimers,
  postStopTimer,
  postFixedCharge,
} = require('../controllers/billingController');
const { requireStaffAuth, requirePermission } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireStaffAuth);

router.post('/rates', requirePermission('viewBillingRates'), setBillingRate);
router.patch('/rates/attorney-default', requirePermission('viewBillingRates'), setAttorneyDefaultRate);
router.get('/rates', requirePermission('viewBillingRates'), listBillingRates);

router.post('/time-entries', postTimeEntry);
router.get('/time-entries', listTimeEntries);
router.post('/time-entries/timer/start', postStartTimer);
router.get('/time-entries/timer/active', listActiveTimers);
router.post('/time-entries/timer/:id/stop', postStopTimer);

router.post('/fixed-charges', postFixedCharge);

module.exports = router;
