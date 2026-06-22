const { BillingRate, User, Matter } = require('../models');

/**
 * Rate Resolution - Section 6.1 Rate Setting & Assignment
 * "Resolution logic: when a time entry is created, the system applies the most specific
 * rate available - matter-level override, if set, takes precedence over practice-area rate,
 * which takes precedence over the attorney's firm-wide default."
 *
 * "Rate changes apply only to time entries created after the change - previously logged
 * entries retain the rate that was in effect at the time" - this function is called ONLY at
 * TimeEntry creation time and its result is snapshotted onto the TimeEntry document
 * (rateApplied/rateSource), so later changes to BillingRate/User.defaultHourlyRate never
 * retroactively affect entries that already resolved a rate.
 */
async function resolveRate({ firmId, attorneyId, matterId, practiceArea }) {
  // 1. Matter-level override - check Matter.matterRateOverride OR a BillingRate doc at level=Matter
  const matter = await Matter.findById(matterId).select('matterRateOverride practiceArea');
  if (matter?.matterRateOverride != null) {
    return { rate: matter.matterRateOverride, source: 'MatterOverride' };
  }

  const matterLevelRate = await BillingRate.findOne({
    firm: firmId,
    attorney: attorneyId,
    level: 'Matter',
    matter: matterId,
  }).sort({ effectiveFrom: -1 });
  if (matterLevelRate) {
    return { rate: matterLevelRate.rate, source: 'MatterOverride' };
  }

  // 2. Practice-area override
  const effectivePracticeArea = practiceArea || matter?.practiceArea;
  const practiceAreaRate = await BillingRate.findOne({
    firm: firmId,
    attorney: attorneyId,
    level: 'PracticeArea',
    practiceArea: effectivePracticeArea,
  }).sort({ effectiveFrom: -1 });
  if (practiceAreaRate) {
    return { rate: practiceAreaRate.rate, source: 'PracticeAreaOverride' };
  }

  // 3. Attorney's firm-wide default
  const attorney = await User.findById(attorneyId).select('defaultHourlyRate');
  if (attorney?.defaultHourlyRate != null) {
    return { rate: attorney.defaultHourlyRate, source: 'AttorneyDefault' };
  }

  throw new Error(
    'No billing rate could be resolved for this attorney: no matter override, practice-area override, or firm-wide default rate is set.'
  );
}

module.exports = { resolveRate };
