const { Lead, IntakeSubmission } = require('../models');
const { checkConflicts } = require('./conflictCheckService');
const { logAction } = require('./auditLogService');
const { sendForSignature } = require('./eSignatureService');

/**
 * Intake service - Section 2.2 Intake Logic
 * "Submitted intake forms create a Lead record in a review queue - they do not create a
 * Client or Matter." Reviewer can accept (Lead -> Contacted), decline (-> Declined), or flag
 * for further info. Conflict check runs against opposing party names BEFORE the Lead is
 * accepted (surfaced as a flag, not a hard block - the firm decides).
 */

async function submitIntakeForm({ firmId, formConfigId, rawValues }) {
  const submission = await IntakeSubmission.create({
    firm: firmId,
    formConfig: formConfigId,
    rawValues,
  });
  return submission;
}

async function reviewIntakeSubmission({ submissionId, decision, reviewedBy, responsibleAttorney = null }) {
  const submission = await IntakeSubmission.findById(submissionId);
  if (!submission) throw new Error('Intake submission not found');
  if (submission.reviewStatus !== 'Pending') {
    throw new Error('This submission has already been reviewed.');
  }

  const v = submission.rawValues || {};
  const opposingParties = Array.isArray(v.opposingParties)
    ? v.opposingParties
    : (v.opposingParties || '').split(',').map((s) => s.trim()).filter(Boolean);

  if (decision === 'FlaggedForInfo') {
    submission.reviewStatus = 'FlaggedForInfo';
    submission.reviewedBy = reviewedBy;
    submission.reviewedAt = new Date();
    await submission.save();
    return { submission, lead: null };
  }

  // Section 2.2: submitted intake forms create a Lead in a review queue regardless of
  // outcome detail, but here we create it specifically on Accept/Decline so the Lead's
  // status reflects the reviewer's decision directly (New/Contacted on accept, Declined).
  const { conflictFlag, conflictDetails } = await checkConflicts(firmId, opposingParties);

  const lead = await Lead.create({
    firm: firmId,
    firstName: v.firstName,
    lastName: v.lastName,
    email: v.email,
    phone: v.phone,
    practiceArea: v.practiceArea || 'General',
    matterDescription: v.matterDescription || '',
    opposingParties,
    referralSource: v.referralSource || '',
    status: decision === 'Accepted' ? 'Contacted' : 'Declined',
    conflictFlag,
    conflictDetails,
    responsibleAttorney,
    source: 'IntakeForm',
    createdBy: reviewedBy,
  });

  submission.reviewStatus = decision;
  submission.reviewedBy = reviewedBy;
  submission.reviewedAt = new Date();
  submission.resultingLead = lead._id;
  await submission.save();

  await logAction({
    firm: firmId,
    actingUser: reviewedBy,
    actionType: 'Create',
    recordModel: 'Lead',
    recordId: lead._id,
    description: `Intake submission reviewed (${decision}); Lead created for ${lead.firstName} ${lead.lastName}.${conflictFlag ? ' CONFLICT FLAGGED.' : ''}`,
  });

  return { submission, lead };
}

/**
 * Section 2.2 last bullet: "Sending the engagement letter for signature moves the Lead to
 * Engagement Sent; the Lead remains in this status until the signature event converts it."
 */
async function sendEngagementLetter({ leadId, documentLabel, sentBy }) {
  const lead = await Lead.findById(leadId);
  if (!lead) throw new Error('Lead not found');
  if (lead.status === 'Converted') throw new Error('Lead is already converted.');

  const request = await sendForSignature({
    firmId: lead.firm,
    leadId: lead._id,
    documentLabel: documentLabel || `Engagement Letter - ${lead.firstName} ${lead.lastName}`,
    purpose: 'EngagementLetter',
    signerName: `${lead.firstName} ${lead.lastName}`,
    signerEmail: lead.email,
    sentBy,
  });

  lead.status = 'Engagement Sent';
  lead.engagementESignatureRequest = request._id;
  await lead.save();

  return { lead, request };
}

module.exports = { submitIntakeForm, reviewIntakeSubmission, sendEngagementLetter };
