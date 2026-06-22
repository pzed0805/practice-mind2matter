const asyncHandler = require('express-async-handler');
const { Note } = require('../models');
const { createNote, editNote } = require('../services/noteService');

/** POST /api/notes */
const postNote = asyncHandler(async (req, res) => {
  const { clientId, matterId, body, tag } = req.body;
  const note = await createNote({ firmId: req.firmId, clientId, matterId, body, tag, authoredBy: req.user._id });
  res.status(201).json(note);
});

/** GET /api/notes?matterId=&clientId=&tag=&q= - Section 4 full-text search + filter */
const listNotes = asyncHandler(async (req, res) => {
  const { matterId, clientId, tag, q } = req.query;
  const query = { firm: req.firmId };
  if (matterId) query.matter = matterId;
  if (clientId) query.client = clientId;
  if (tag) query.tag = tag;
  if (q) query.$text = { $search: q };

  const notes = await Note.find(query).populate('authoredBy', 'name').sort({ createdAt: -1 });
  res.json(notes);
});

/** PATCH /api/notes/:id - "edit" creates a new linked version (Section 4 immutability) */
const patchNote = asyncHandler(async (req, res) => {
  const newVersion = await editNote({ noteId: req.params.id, newBody: req.body.body, editedBy: req.user._id });
  res.json(newVersion);
});

module.exports = { postNote, listNotes, patchNote };
