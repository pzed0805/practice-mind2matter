const mongoose = require('mongoose');

/**
 * CustomFieldDefinition - Section 1.8 Custom Fields
 * Firms can define additional fields beyond system defaults on Lead, Client, and Matter
 * records. Definable per practice area so different matter types surface different fields.
 * Values live as first-class data (see customFieldValues map on each entity) so they are
 * searchable and reportable, not a notes blob.
 */
const customFieldDefinitionSchema = new mongoose.Schema(
  {
    firm: { type: mongoose.Schema.Types.ObjectId, ref: 'Firm', required: true },
    appliesTo: { type: String, enum: ['Lead', 'Client', 'Matter'], required: true },

    // null = applies to all practice areas; otherwise scoped to one practice area
    practiceArea: { type: String, default: null },

    label: { type: String, required: true, trim: true },
    fieldKey: { type: String, required: true, trim: true }, // machine key, unique per appliesTo+firm
    fieldType: {
      type: String,
      enum: ['text', 'number', 'date', 'boolean', 'select'],
      default: 'text',
    },
    options: { type: [String], default: [] }, // for fieldType=select

    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

customFieldDefinitionSchema.index(
  { firm: 1, appliesTo: 1, fieldKey: 1 },
  { unique: true }
);

module.exports = mongoose.model('CustomFieldDefinition', customFieldDefinitionSchema);
