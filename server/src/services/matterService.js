const { Matter } = require('../models');
const { addTimelineEntry } = require('./matterTimelineService');
const { logAction } = require('./auditLogService');
const { convertLeadToClient } = require('./leadConversionService');

/**
 * Matter service - Section 1.4 status changes + Section 1.3 manual-conversion path.
 *
 * markEngagementSignedManually is the SECOND of the two allowed conversion trigger points
 * (Section 1.3: "...or marked as signed by attorney record if executed outside the
 * system"). It calls the same convertLeadToClient() as the e-signature completion path, so
 * both routes funnel through identical enforcement/side-effects.
 */
async function markEngagementSignedManually({
  leadId,
  matterName,
  practiceArea,
  responsibleAttorney,
  retainerAmountAgreed = 0,
  billingType = 'Hourly',
  actingUser,
}) {
  return convertLeadToClient({
    leadId,
    matterName,
    practiceArea,
    responsibleAttorney,
    retainerAmountAgreed,
    billingType,
    triggeringESignatureRequestId: null,
    actingUser,
  });
}

async function changeMatterStatus({ matterId, newStatus, actingUser }) {
  const matter = await Matter.findById(matterId);
  if (!matter) throw new Error('Matter not found');

  const oldStatus = matter.status;
  matter.status = newStatus;
  if (newStatus === 'Closed' && !matter.closeDate) matter.closeDate = new Date();
  await matter.save();

  await addTimelineEntry({
    firm: matter.firm,
    matter: matter._id,
    type: 'StatusChange',
    title: `Status changed: ${oldStatus} → ${newStatus}`,
    actor: actingUser,
  });

  await logAction({
    firm: matter.firm,
    actingUser,
    actionType: 'StatusChange',
    recordModel: 'Matter',
    recordId: matter._id,
    description: `Matter status changed from "${oldStatus}" to "${newStatus}".`,
  });

  return matter;
}

module.exports = { markEngagementSignedManually, changeMatterStatus };
