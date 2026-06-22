const { FixedCharge } = require('../models');
const { addTimelineEntry } = require('./matterTimelineService');
const { logAction } = require('./auditLogService');

/**
 * Fixed Charge service - Section 6.3 Fixed Charges
 */
async function createFixedCharge({
  firmId,
  matterId,
  date,
  amount,
  clientFacingDescription,
  internalNote = '',
  billable = true,
  actingUser,
}) {
  const charge = await FixedCharge.create({
    firm: firmId,
    matter: matterId,
    date: date || new Date(),
    amount,
    clientFacingDescription,
    internalNote,
    billable,
    createdBy: actingUser,
  });

  await addTimelineEntry({
    firm: firmId,
    matter: matterId,
    type: 'FixedCharge',
    title: billable ? 'Fixed charge added' : 'Non-billable charge logged',
    description: clientFacingDescription,
    refModel: 'FixedCharge',
    refId: charge._id,
    actor: actingUser,
  });

  await logAction({
    firm: firmId,
    actingUser,
    actionType: 'Create',
    recordModel: 'FixedCharge',
    recordId: charge._id,
    description: `Fixed charge of $${amount} added to matter ${matterId} (${billable ? 'billable' : 'non-billable'}).`,
  });

  return charge;
}

module.exports = { createFixedCharge };
