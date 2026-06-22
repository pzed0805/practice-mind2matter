const express = require('express');
const { createEvent, listEvents, completeEvent } = require('../controllers/calendarController');
const { requireStaffAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireStaffAuth);

router.post('/', createEvent);
router.get('/', listEvents);
router.patch('/:id/complete', completeEvent);

module.exports = router;
