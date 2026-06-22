# Build plan

## Core entities
- Firm, User (Attorney/Staff roles)
- Lead -> Client (conversion gated by signature event)
- Matter (linked to client(s), retainer fields, custom status)
- CustomField (per practice area, on Lead/Client/Matter)
- IntakeForm (per practice area config) + IntakeSubmission
- CalendarEvent (+ deadline flag, reminders)
- Note (immutable, versioned via linked new note)
- Document + DocumentVersion
- BillingRate (firm default / practice-area override / matter override)
- TimeEntry (client-facing desc + internal note, resolved rate, computed amount)
- FixedCharge (billable/non-billable)
- Invoice + InvoiceLineItem (draft/sent/paid/partial/overdue)
- Payment (Stripe-modeled, retainer vs invoice tagged)
- ESignatureRequest + ESignatureEvent (audit trail) + Certificate
- Message (per-matter thread) + MessageAttachment
- AuditLogEntry (append-only, firm-wide)
- MatterTimelineEntry (auto-built from notes/docs/status/calendar/messages/payments)
- DashboardService (live query aggregations)

## Key enforced logic (must implement as real guards, not just UI)
1. No Matter/billing/time entry/portal access until Lead->Client conversion (signature event)
2. Rate resolution: matter override > practice-area override > attorney firm default
3. Rate changes don't retroactively affect existing time entries (snapshot rate at entry creation)
4. Invoice totals locked once finalized; further changes = credit/adjustment entries
5. Internal Notes never serialized to client-facing endpoints/invoice/portal
6. Matter summary block auto-recomputed from timeline events (derived, not stored-authoritative... 
   but for query perf we'll store a denormalized summary that's recalculated on each relevant write)
7. Audit log: append-only at DB layer (no update/delete routes exposed, plus pre-hooks blocking mutation)
8. Notes immutable: edits create new note linked via `previousVersion` pointer
9. Document versioning: same name+location => new version, not overwrite
10. Portal access: client JWT scoped to only their client_id; middleware enforces on every portal route
11. Draft invoices excluded from portal visibility
12. Conflict check: opposing party name cross-referenced against client/lead/opposing-party names firm-wide
13. Messaging: stored as source of truth; "email" is simulated as a notification log entry only (no real send)
14. Read receipts: Delivered on create, Read on portal/matter view open (explicit endpoint hit)
15. Reminder intervals: generate scheduled reminder docs per deadline; a cron-like script (node-cron) evaluates due reminders
