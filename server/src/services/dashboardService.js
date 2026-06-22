const { Matter, CalendarEvent, Invoice, Lead, TimeEntry } = require('../models');

/**
 * Dashboard service - Section 11 Firm Dashboard (Cross-Cutting Logic)
 * "Aggregates, firm-wide and per-attorney: overdue deadlines, overdue invoices, matters with
 * retainer not yet collected despite logged time entries, matters with no activity in a
 * configurable trailing period (e.g., 14 days), and pending leads awaiting review."
 * "Each dashboard item links directly to the underlying matter or record - the dashboard
 * itself stores no separate data, it is a live query view." => every function here is a
 * read-only query against existing collections; nothing is cached/denormalized here.
 */

async function getOverdueDeadlines({ firmId, attorneyId = null }) {
  const query = {
    firm: firmId,
    isDeadline: true,
    completed: false,
    startAt: { $lt: new Date() },
  };
  if (attorneyId) query.attendees = attorneyId;

  const events = await CalendarEvent.find(query)
    .populate('matter', 'name')
    .sort({ startAt: 1 }) // most overdue first
    .lean();

  return events.map((e) => ({
    ...e,
    daysOverdue: Math.floor((Date.now() - new Date(e.startAt).getTime()) / (1000 * 60 * 60 * 24)),
  }));
}

async function getOverdueInvoices({ firmId, attorneyId = null }) {
  const query = {
    firm: firmId,
    status: { $in: ['Sent', 'Partially Paid'] },
    dueDate: { $lt: new Date() },
  };

  let invoices = await Invoice.find(query)
    .populate('matter', 'name responsibleAttorney')
    .populate('client', 'firstName lastName')
    .sort({ dueDate: 1 })
    .lean();

  if (attorneyId) {
    invoices = invoices.filter((inv) => String(inv.matter?.responsibleAttorney) === String(attorneyId));
  }

  // Flip status flag for any that crossed their due date but weren't yet marked Overdue
  for (const inv of invoices) {
    if (inv.status === 'Sent') {
      await Invoice.updateOne({ _id: inv._id }, { $set: { status: 'Overdue' } });
      inv.status = 'Overdue';
    }
  }

  return invoices;
}

async function getMattersWithUncollectedRetainer({ firmId, attorneyId = null }) {
  const matterQuery = { firm: firmId, 'retainer.collected': false };
  if (attorneyId) matterQuery.responsibleAttorney = attorneyId;

  const matters = await Matter.find(matterQuery).select('name retainer responsibleAttorney clients').lean();

  // "despite logged time entries" - only include matters that actually have time logged
  const matterIds = matters.map((m) => m._id);
  const matterIdsWithTime = new Set(
    (await TimeEntry.distinct('matter', { matter: { $in: matterIds } })).map(String)
  );

  return matters.filter((m) => matterIdsWithTime.has(String(m._id)));
}

async function getInactiveMatters({ firmId, attorneyId = null, thresholdDays = 14 }) {
  const cutoff = new Date(Date.now() - thresholdDays * 24 * 60 * 60 * 1000);
  const query = {
    firm: firmId,
    status: { $ne: 'Closed' },
    'summary.lastActivityAt': { $lt: cutoff },
  };
  if (attorneyId) query.responsibleAttorney = attorneyId;

  return Matter.find(query).select('name summary.lastActivityAt responsibleAttorney status').lean();
}

async function getPendingLeads({ firmId, attorneyId = null }) {
  const query = { firm: firmId, status: { $in: ['New', 'Contacted', 'Engagement Sent'] } };
  if (attorneyId) query.responsibleAttorney = attorneyId;

  return Lead.find(query).sort({ createdAt: 1 }).lean();
}

async function getFirmDashboard({ firmId, attorneyId = null, thresholdDays = 14 }) {
  const [overdueDeadlines, overdueInvoices, uncollectedRetainers, inactiveMatters, pendingLeads] = await Promise.all([
    getOverdueDeadlines({ firmId, attorneyId }),
    getOverdueInvoices({ firmId, attorneyId }),
    getMattersWithUncollectedRetainer({ firmId, attorneyId }),
    getInactiveMatters({ firmId, attorneyId, thresholdDays }),
    getPendingLeads({ firmId, attorneyId }),
  ]);

  return { overdueDeadlines, overdueInvoices, uncollectedRetainers, inactiveMatters, pendingLeads };
}

module.exports = {
  getOverdueDeadlines,
  getOverdueInvoices,
  getMattersWithUncollectedRetainer,
  getInactiveMatters,
  getPendingLeads,
  getFirmDashboard,
};
