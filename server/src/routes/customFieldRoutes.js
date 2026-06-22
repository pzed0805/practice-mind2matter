const express = require('express');
const { createCustomField, listCustomFields } = require('../controllers/customFieldController');
const { requireStaffAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireStaffAuth);

router.post('/', createCustomField);
router.get('/', listCustomFields);

module.exports = router;
