const asyncHandler = require('express-async-handler');
const { CustomFieldDefinition } = require('../models');

/** POST /api/custom-fields - Section 1.8 */
const createCustomField = asyncHandler(async (req, res) => {
  const { appliesTo, practiceArea, label, fieldKey, fieldType, options } = req.body;
  const def = await CustomFieldDefinition.create({
    firm: req.firmId,
    appliesTo,
    practiceArea: practiceArea || null,
    label,
    fieldKey,
    fieldType,
    options: options || [],
  });
  res.status(201).json(def);
});

/** GET /api/custom-fields?appliesTo=&practiceArea= */
const listCustomFields = asyncHandler(async (req, res) => {
  const { appliesTo, practiceArea } = req.query;
  const query = { firm: req.firmId, active: true };
  if (appliesTo) query.appliesTo = appliesTo;
  if (practiceArea) query.$or = [{ practiceArea }, { practiceArea: null }];
  const defs = await CustomFieldDefinition.find(query);
  res.json(defs);
});

module.exports = { createCustomField, listCustomFields };
