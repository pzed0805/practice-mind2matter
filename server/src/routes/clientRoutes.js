const express = require('express');
const { listClients, getClient, updateClient } = require('../controllers/clientController');
const { requireStaffAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireStaffAuth);

// No POST / here - Clients are only created via Lead-to-Client conversion (Section 1.3).
router.get('/', listClients);
router.get('/:id', getClient);
router.patch('/:id', updateClient);

module.exports = router;
