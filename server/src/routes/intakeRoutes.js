const express = require('express');
const { createFormConfig, listFormConfigs, listSubmissions, postReview } = require('../controllers/intakeController');
const { requireStaffAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireStaffAuth);

router.post('/forms', createFormConfig);
router.get('/forms', listFormConfigs);
router.get('/submissions', listSubmissions);
router.post('/submissions/:id/review', postReview);

module.exports = router;
