const express = require('express');
const { getDashboard } = require('../controllers/dashboardController');
const { requireStaffAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireStaffAuth);

router.get('/', getDashboard);

module.exports = router;
