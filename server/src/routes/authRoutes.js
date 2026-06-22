const express = require('express');
const { registerFirm, login, getMe } = require('../controllers/authController');
const { requireStaffAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register-firm', registerFirm);
router.post('/login', login);
router.get('/me', requireStaffAuth, getMe);

module.exports = router;
