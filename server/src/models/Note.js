const mongoose = require('mongoose');

/**
 * Note - Section 4 Notes
 * Free-text notes attached to a client or matter record. Each note is timestamped and
 * attributed; notes are NOT editable after creation - edits create a new linked note,
 * preserving the original (immutability enforced at route layer, no PUT/PATCH exposed,
 * plus a pre-update hook here as a hard backstop).
 */
const noteSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },

    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null },
    matter: { type: mongoose.Schema.Types.ObjectId, ref: 'Matter', default: null },

    body: { type: String, required: true },

    // Section 4 - optional type tag to support filtering
    tag: {
      type: String,
      enum: ['Client Call', 'Internal', 'Research', 'Court Appearance', 'Other'],
      default: 'Other',
    },

    authoredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // Immutability chain: editing creates a new Note with previousVersion pointing back.
    previousVersion: { type: mongoose.Schema.Types.ObjectId, ref: 'Note', default: null },
    supersededBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Note', default: null },
  },
  { timestamps: true }
);

noteSchema.index({ client: 1, createdAt: -1 });
noteSchema.index({ matter: 1, createdAt: -1 });
noteSchema.index({ firm: 1, body: 'text' });

// Hard backstop: block any attempt to mutate body/tag/authoredBy post-creation via
// findOneAndUpdate-style calls. Application code should never call these for Notes;
// this hook exists so a future bug doesn't silently violate the immutability rule.
function blockMutationOfImmutableFields(next) {
  const update = this.getUpdate() || {};
  const attemptedFields = Object.keys(update.$set || update);
  const forbidden = ['body', 'tag', 'authoredBy', 'createdAt'];
  if (attemptedFields.some((f) => forbidden.includes(f))) {
    return next(new Error('Notes are immutable: body/tag/authoredBy cannot be modified after creation.'));
  }
  next();
}
noteSchema.pre('findOneAndUpdate', blockMutationOfImmutableFields);
noteSchema.pre('updateOne', blockMutationOfImmutableFields);

module.exports = mongoose.model('Note', noteSchema);
