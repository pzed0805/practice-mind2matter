const express = require('express');
const { postNote, listNotes, patchNote } = require('../controllers/noteController');
const { requireStaffAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(requireStaffAuth);

router.post('/', postNote);
router.get('/', listNotes);
router.patch('/:id', patchNote); // "edit" => creates new linked version, never mutates original

module.exports = router;
