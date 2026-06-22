const express = require('express');
const { getPublicFormConfig, postPublicSubmission } = require('../controllers/intakeController');

const router = express.Router();

// PUBLIC - no auth. This is the web-embeddable form referenced in Section 2.1.
router.get('/:slug', getPublicFormConfig);
router.post('/:slug/submit', postPublicSubmission);

module.exports = router;
