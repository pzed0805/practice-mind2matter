const { Note } = require('../models');
const { addTimelineEntry } = require('./matterTimelineService');
const { logAction } = require('./auditLogService');

/**
 * Note service - Section 4 Notes
 * Notes are not editable after creation - "edits" create a new linked Note with
 * previousVersion pointing to the original, and the original gets supersededBy set. The
 * original is never mutated in place (Note model also hard-blocks direct field mutation).
 */
async function createNote({ firmId, clientId = null, matterId = null, body, tag = 'Other', authoredBy }) {
  if (!clientId && !matterId) throw new Error('A note must be attached to a client or a matter.');

  const note = await Note.create({
    firm: firmId,
    client: clientId,
    matter: matterId,
    body,
    tag,
    authoredBy,
  });

  if (matterId) {
    await addTimelineEntry({
      firm: firmId,
      matter: matterId,
      type: 'Note',
      title: `Note added${tag !== 'Other' ? ` (${tag})` : ''}`,
      description: body.length > 200 ? `${body.slice(0, 200)}…` : body,
      refModel: 'Note',
      refId: note._id,
      actor: authoredBy,
      // Section 1.7: "last client contact is the most recent timeline entry tagged as a
      // client communication" - a note tagged 'Client Call' qualifies.
      isClientCommunication: tag === 'Client Call',
      communicationMethod: tag === 'Client Call' ? 'Note: Client Call' : null,
    });
  }

  await logAction({
    firm: firmId,
    actingUser: authoredBy,
    actionType: 'Create',
    recordModel: 'Note',
    recordId: note._id,
    description: `Note added${matterId ? ` to matter ${matterId}` : ` to client ${clientId}`}.`,
  });

  return note;
}

/** "Editing" a note: create a new Note version, link both directions, never mutate original. */
async function editNote({ noteId, newBody, editedBy }) {
  const original = await Note.findById(noteId);
  if (!original) throw new Error('Note not found');
  if (original.supersededBy) throw new Error('This note has already been superseded by a newer version.');

  const newVersion = await Note.create({
    firm: original.firm,
    client: original.client,
    matter: original.matter,
    body: newBody,
    tag: original.tag,
    authoredBy: editedBy,
    previousVersion: original._id,
  });

  // Setting supersededBy is the one allowed post-creation field write on Note - it's not in
  // the model's blocked-fields list (body/tag/authoredBy/createdAt), so this passes the guard.
  original.supersededBy = newVersion._id;
  await original.save();

  await logAction({
    firm: original.firm,
    actingUser: editedBy,
    actionType: 'Edit',
    recordModel: 'Note',
    recordId: newVersion._id,
    description: `Note ${original._id} superseded by new version ${newVersion._id} (original preserved, immutable).`,
  });

  return newVersion;
}

module.exports = { createNote, editNote };
