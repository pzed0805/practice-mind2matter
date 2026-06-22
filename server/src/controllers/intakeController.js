const asyncHandler = require('express-async-handler');
const { IntakeFormConfig, IntakeSubmission } = require('../models');
const { submitIntakeForm, reviewIntakeSubmission } = require('../services/intakeService');

/** POST /api/intake-forms - Section 2.1 firm configures a form per practice area */
const createFormConfig = asyncHandler(async (req, res) => {
  const { practiceArea, title, fields, publicSlug } = req.body;
  const config = await IntakeFormConfig.create({
    firm: req.firmId,
    practiceArea,
    title,
    fields,
    publicSlug,
  });
  res.status(201).json(config);
});

/** GET /api/intake-forms */
const listFormConfigs = asyncHandler(async (req, res) => {
  const configs = await IntakeFormConfig.find({ firm: req.firmId, active: true });
  res.json(configs);
});

/** GET /api/public/intake-forms/:slug - PUBLIC, web-embeddable form definition */
const getPublicFormConfig = asyncHandler(async (req, res) => {
  const config = await IntakeFormConfig.findOne({ publicSlug: req.params.slug, active: true });
  if (!config) {
    res.status(404);
    throw new Error('Intake form not found.');
  }
  res.json(config);
});

/** POST /api/public/intake-forms/:slug/submit - PUBLIC, Section 2.2 */
const postPublicSubmission = asyncHandler(async (req, res) => {
  const config = await IntakeFormConfig.findOne({ publicSlug: req.params.slug, active: true });
  if (!config) {
    res.status(404);
    throw new Error('Intake form not found.');
  }
  const submission = await submitIntakeForm({ firmId: config.firm, formConfigId: config._id, rawValues: req.body });
  res.status(201).json({ message: 'Submission received and queued for review.', submissionId: submission._id });
});

/** GET /api/intake-submissions?reviewStatus= - staff review queue */
const listSubmissions = asyncHandler(async (req, res) => {
  const { reviewStatus } = req.query;
  const query = { firm: req.firmId };
  if (reviewStatus) query.reviewStatus = reviewStatus;
  const submissions = await IntakeSubmission.find(query).populate('formConfig', 'title practiceArea').sort({ createdAt: -1 });
  res.json(submissions);
});

/** POST /api/intake-submissions/:id/review - Section 2.2 accept/decline/flag */
const postReview = asyncHandler(async (req, res) => {
  const { decision, responsibleAttorney } = req.body;
  const result = await reviewIntakeSubmission({
    submissionId: req.params.id,
    decision,
    reviewedBy: req.user._id,
    responsibleAttorney,
  });
  res.json(result);
});

module.exports = { createFormConfig, listFormConfigs, getPublicFormConfig, postPublicSubmission, listSubmissions, postReview };
