const { Lead, Client, Matter } = require('../models');
const { logAction } = require('./auditLogService');
const { addTimelineEntry } = require('./matterTimelineService');

/**
 * Lead-to-Client Conversion - Section 1.3 Lead-to-Client Conversion Logic
 *
 * "Conversion is triggered by ONE event: the engagement letter / retainer agreement is
 * signed (via the e-signature module, or marked as signed by attorney record if executed
 * outside the system). Until that signature event fires, no Matter, billing, time entry,
 * or portal access can be created against that Lead - this is SYSTEM-ENFORCED, not just a
 * UI convention."
 *
 * This function is the ONLY path in the codebase allowed to create a Client record or the
 * Matter that originates a client relationship. It is called from exactly two places:
 *   1. eSignatureService.completeSigning(), when the completed request has
 *      purpose='EngagementLetter' and is linked to a Lead.
 *   2. leadController.markEngagementSignedManually(), for engagement letters executed
 *      outside the system (wet-ink signature, attorney attests it's signed).
 * No other route or service may construct a Client document - Client has no other creation
 * path in the entire codebase, which is the data-layer half of the enforcement described
 * above. The route layer never exposes a generic "POST /clients" endpoint for this reason.
 */
async function convertLeadToClient({
  leadId,
  matterName,
  practiceArea,
  responsibleAttorney,
  retainerAmountAgreed = 0,
  billingType = 'Hourly',
  triggeringESignatureRequestId = null,
  actingUser = null, // null if system-triggered by e-signature completion webhook-equivalent
}) {
  const lead = await Lead.findById(leadId);
  if (!lead) throw new Error('Lead not found');
  if (lead.status === 'Converted') {
    throw new Error('Lead has already been converted; cannot convert twice.');
  }

  // 1. Create the Client record from the Lead's contact info
  const client = await Client.create({
    firm: lead.firm,
    firstName: lead.firstName,
    lastName: lead.lastName,
    email: lead.email,
    phone: lead.phone,
    sourceLead: lead._id,
    customFieldValues: {},
    portalAccess: { enabled: true, passwordHash: null, lastLoginAt: null },
  });

  // 2. Create the linked Matter record
  const matter = await Matter.create({
    firm: lead.firm,
    name: matterName || `${lead.firstName} ${lead.lastName} - ${practiceArea || lead.practiceArea}`,
    practiceArea: practiceArea || lead.practiceArea,
    clients: [client._id],
    responsibleAttorney: responsibleAttorney || lead.responsibleAttorney,
    status: 'Intake',
    billingType,
    retainer: {
      amountAgreed: retainerAmountAgreed,
      collected: false,
      dateCollected: null,
      amountCollected: 0,
    },
  });

  client.matters.push(matter._id);
  await client.save();

  // 3. Set Lead status to Converted and link the resulting records
  lead.status = 'Converted';
  lead.convertedClient = client._id;
  lead.convertedMatter = matter._id;
  lead.convertedAt = new Date();
  if (triggeringESignatureRequestId) {
    lead.engagementESignatureRequest = triggeringESignatureRequestId;
  }
  await lead.save();

  // 4. Portal access already enabled by default on Client creation above (Section 7.1:
  //    "Portal access is granted automatically at Lead-to-Client conversion; it does not
  //    exist before that point.")

  await logAction({
    firm: lead.firm,
    actingUser,
    actorType: actingUser ? 'User' : 'System',
    actionType: 'Create',
    recordModel: 'Client',
    recordId: client._id,
    description: `Lead "${lead.firstName} ${lead.lastName}" converted to Client on engagement signature; Matter "${matter.name}" created.`,
    metadata: { leadId: lead._id, matterId: matter._id },
  });

  await addTimelineEntry({
    firm: lead.firm,
    matter: matter._id,
    type: 'StatusChange',
    title: 'Matter opened',
    description: 'Created automatically on Lead-to-Client conversion (engagement letter signed).',
    actorType: actingUser ? 'User' : 'System',
    actor: actingUser,
  });

  return { client, matter, lead };
}

module.exports = { convertLeadToClient };
