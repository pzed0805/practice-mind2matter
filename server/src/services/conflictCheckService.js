const { Lead, Client } = require('../models');

/**
 * Conflict Check - Section 2.2 Intake Logic
 * "Opposing party name(s) entered at intake are checked against the firm's existing client,
 * lead, and opposing-party records; any name match across the firm's history is surfaced as
 * a conflict flag before the Lead is accepted."
 *
 * Checks the candidate opposing-party names against three corpora within the firm:
 *   1. Existing Client names (a past/current client could now be an opposing party)
 *   2. Existing Lead names (firstName + lastName)
 *   3. Opposing-party names already recorded on other Leads
 * Matching is case-insensitive exact-on-normalized-string for this implementation; firms
 * with fuzzy-matching needs can extend this with a string-similarity library later.
 */
async function checkConflicts(firmId, opposingPartyNames = []) {
  if (!opposingPartyNames.length) return { conflictFlag: false, conflictDetails: [] };

  const normalized = opposingPartyNames
    .map((n) => (n || '').trim().toLowerCase())
    .filter(Boolean);

  if (!normalized.length) return { conflictFlag: false, conflictDetails: [] };

  const details = [];

  // 1. Match against existing Client full names
  const clients = await Client.find({ firm: firmId }).select('firstName lastName').lean();
  for (const c of clients) {
    const full = `${c.firstName} ${c.lastName}`.trim().toLowerCase();
    if (normalized.includes(full)) {
      details.push(`Matches existing client: ${c.firstName} ${c.lastName}`);
    }
  }

  // 2. Match against existing Lead full names
  const leads = await Lead.find({ firm: firmId }).select('firstName lastName').lean();
  for (const l of leads) {
    const full = `${l.firstName} ${l.lastName}`.trim().toLowerCase();
    if (normalized.includes(full)) {
      details.push(`Matches existing lead: ${l.firstName} ${l.lastName}`);
    }
  }

  // 3. Match against opposing-party names already recorded on other Leads
  const leadsWithOpposing = await Lead.find({
    firm: firmId,
    opposingParties: { $exists: true, $ne: [] },
  })
    .select('firstName lastName opposingParties')
    .lean();

  for (const l of leadsWithOpposing) {
    for (const op of l.opposingParties) {
      if (normalized.includes((op || '').trim().toLowerCase())) {
        details.push(`Matches opposing party on file for matter involving ${l.firstName} ${l.lastName}: ${op}`);
      }
    }
  }

  return { conflictFlag: details.length > 0, conflictDetails: details };
}

module.exports = { checkConflicts };
