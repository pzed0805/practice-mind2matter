# Practice365

**Practice Management & Client/Matter CRM for Solo and Small Law Firms**

Full-stack application built from the Mind2Matter spec:
- **Backend**: Node.js + Express + MongoDB (Mongoose)
- **Frontend**: React + Vite (SPA, no framework/CSS libraries)
- **Auth**: JWT (separate tokens for staff and client portal)

---

## Prerequisites

- **Node.js** v18 or later
- **MongoDB** — local (`mongodb://127.0.0.1:27017`) or MongoDB Atlas URI
- `npm` v9+

---

## 1. Clone / extract the project

```
practice365/
├── server/     ← Node.js API
└── client/     ← React frontend
```

---

## 2. Configure the server

```bash
cd server
cp .env.example .env
```

Open `.env` and set:

| Variable | Description |
|---|---|
| `MONGO_URI` | Your MongoDB connection string |
| `JWT_SECRET` | A long random string (staff auth) |
| `PORTAL_JWT_SECRET` | A different long random string (portal auth) |
| `SIGNING_LINK_SECRET` | Another random string (e-signature tokens) |
| `APP_BASE_URL` | Base URL of the frontend, e.g. `http://localhost:3000` |
| `UPLOAD_DIR` | Path for uploaded files, e.g. `./uploads` |

**Generate secure secrets:**
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## 3. Install & run the server

```bash
cd server
npm install
npm run seed    # Creates demo firm + logins (optional)
npm run dev     # Development mode (nodemon)
# or
npm start       # Production mode
```

Server starts on **port 5000** (configurable via `PORT` env var).

**Demo credentials (after `npm run seed`):**
- Attorney: `attorney@demolawfirm.test` / `password123`
- Staff: `staff@demolawfirm.test` / `password123`

---

## 4. Install & run the client

```bash
cd client
npm install
npm run dev
```

Frontend starts on **http://localhost:3000** and proxies `/api` requests to port 5000.

---

## 5. Production build

```bash
cd client
npm run build   # outputs to client/dist/
```

Serve `client/dist/` with any static file server (nginx, Vercel, etc.), pointing `/api` requests to the running Node server.

---

## Architecture overview

### Backend (`server/src/`)

```
config/         DB connection
models/         Mongoose schemas (18 models)
services/       Business logic layer — all spec rules enforced here
controllers/    Express request handlers (thin, delegate to services)
routes/         Express routers (staff auth + portal auth + public)
middleware/     Auth guards, matter-access guard, upload, error handler
utils/          JWT helpers, seed script
```

**Key spec enforcement points:**

| Rule (spec section) | Enforced in |
|---|---|
| No Matter/billing before Lead conversion (§1.3) | `leadConversionService` — sole Client creation path; no `POST /clients` route exists |
| Rate resolution: matter > practice area > default (§6.1) | `billingRateService.resolveRate()` |
| Rate snapshot at time-entry creation — no retroactive recalculation (§6.1) | `TimeEntry.rateApplied` field set at creation, never updated |
| Invoice total locked once finalized (§6.4) | `invoiceService.finalizeInvoice()` blocks all edits; adjustments only via `addCreditAdjustment()` |
| Internal notes never in client-facing payloads (§6.2/6.4) | `InvoiceLineItem` schema has no `internalNote` field; portal serializers omit it |
| Matter timeline immutable (§1.6) | `MatterTimelineEntry` has no PUT/PATCH route; `Note` model pre-hooks block field mutation |
| Audit log append-only (§10.2) | `AuditLogEntry` Mongoose pre-hooks block all updates/deletes; no write routes exposed |
| Portal scoped to client's own records only (§7.1) | `requirePortalMatterOwnership` middleware on every portal route |
| Document same name+location = new version (§5.2) | `documentService.uploadDocumentVersion()` find-or-create by identity before inserting version |
| e-signature single-use token (§8.1) | `ESignatureRequest.tokenUsed` flag; completion rejects re-use |
| Conflict check on intake (§2.2) | `conflictCheckService` runs across Client names, Lead names, and opposing-party names |

### Frontend (`client/src/`)

```
App.jsx             React Router setup (staff app + portal + public signing)
components/
  AppLayout.jsx     Sidebar nav shell
  ui.jsx            Design system primitives (Card, Badge, Button, Table, Field)
  Modal.jsx         Dialog wrapper
context/
  AuthContext.jsx       Staff JWT session
  PortalAuthContext.jsx Client portal JWT session
pages/
  DashboardPage.jsx     §11 firm dashboard (live query aggregations)
  leads/                §1.1, §1.3, §2.2
  clients/              §1.2
  matters/
    MatterDetailPage.jsx  §1.7 summary block + §1.6 timeline + 5 tabbed sections
    tabs/
      MatterTimelineTab.jsx  §1.6 immutable timeline
      MatterNotesTab.jsx     §4 notes
      MatterDocumentsTab.jsx §5 documents + versioning
      MatterBillingTab.jsx   §6 time entries, fixed charges, invoices
      MatterMessagesTab.jsx  §7.2 two-way messaging
  calendar/             §3 calendar + deadlines
  billing/              §6.4 invoice overview
  AuditLogPage.jsx      §10 append-only audit log
  settings/             §9 users, permissions, billing rates
  portal/               §7 client portal (login, home, matter view)
  SigningPage.jsx        §8 public e-signature flow
```

---

## API route reference

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register-firm` | Create firm + first attorney |
| POST | `/api/auth/login` | Staff login |
| GET | `/api/auth/me` | Current staff user |
| POST | `/api/leads` | Create lead |
| GET | `/api/leads` | List leads |
| GET | `/api/leads/:id` | Lead detail |
| PATCH | `/api/leads/:id` | Update lead status |
| POST | `/api/leads/:id/send-engagement-letter` | Send e-sign engagement letter |
| POST | `/api/leads/:id/mark-engagement-signed-manually` | Attorney-attested conversion |
| GET | `/api/clients` | List clients |
| GET | `/api/clients/:id` | Client detail |
| PATCH | `/api/clients/:id` | Update client |
| GET | `/api/matters` | List matters |
| GET | `/api/matters/:id` | Matter detail + summary block |
| GET | `/api/matters/:id/timeline` | Immutable matter timeline |
| PATCH | `/api/matters/:id/status` | Change status |
| PATCH | `/api/matters/:id` | Update matter fields |
| PATCH | `/api/matters/:id/retainer` | Mark retainer collected |
| GET/POST | `/api/matters/:id/messages` | Staff-side messaging |
| POST | `/api/notes` | Add note |
| GET | `/api/notes` | List/search notes |
| PATCH | `/api/notes/:id` | "Edit" (creates linked version) |
| POST | `/api/documents/upload` | Upload document |
| GET | `/api/documents` | List documents |
| GET | `/api/documents/:id/versions` | Version history |
| POST | `/api/documents/:id/share` | Share with client portal |
| POST | `/api/calendar-events` | Create calendar event/deadline |
| GET | `/api/calendar-events` | List events |
| PATCH | `/api/calendar-events/:id/complete` | Mark deadline complete |
| GET/PATCH | `/api/billing/rates` | Billing rates (attorney-level override) |
| POST | `/api/billing/time-entries` | Log time |
| GET | `/api/billing/time-entries` | List time entries |
| POST | `/api/billing/time-entries/timer/start` | Start timer |
| GET | `/api/billing/time-entries/timer/active` | Active timers |
| POST | `/api/billing/time-entries/timer/:id/stop` | Stop timer → time entry |
| POST | `/api/billing/fixed-charges` | Add fixed charge |
| POST | `/api/invoices/generate-draft` | Generate draft invoice |
| GET | `/api/invoices` | List invoices |
| GET | `/api/invoices/:id` | Invoice detail |
| PATCH | `/api/invoices/:id/edit-draft` | Edit draft invoice |
| POST | `/api/invoices/:id/finalize` | Finalize (locks invoice) |
| POST | `/api/invoices/:id/credit-adjustment` | Post-finalization adjustment |
| POST | `/api/esignature/send` | Send document for signature |
| GET | `/api/esignature/sign/:token` | Public: load signing session |
| POST | `/api/esignature/sign/:token/event` | Public: log signing step |
| POST | `/api/esignature/sign/:token/complete` | Public: complete signing + optional conversion |
| GET | `/api/esignature` | List e-signature requests |
| GET | `/api/audit-log` | Query audit log |
| GET | `/api/dashboard` | Firm dashboard aggregation |
| GET/POST | `/api/intake/forms` | Intake form configs |
| GET/POST | `/api/intake/submissions` | Intake submission queue |
| POST | `/api/intake/submissions/:id/review` | Accept/decline/flag |
| GET/POST | `/api/custom-fields` | Custom field definitions |
| GET/POST | `/api/users` | Users |
| PATCH | `/api/users/:id/permissions` | Update staff permissions |
| GET/PATCH | `/api/firm` | Firm settings + branding |
| POST | `/api/portal/auth/set-password` | Client sets portal password |
| POST | `/api/portal/auth/login` | Client portal login |
| GET | `/api/portal/auth/me` | Portal: current client |
| GET | `/api/portal/matters/:id` | Portal: matter status |
| GET | `/api/portal/matters/:id/documents` | Portal: shared documents |
| GET | `/api/portal/matters/:id/invoices` | Portal: invoices (no drafts) |
| GET/POST | `/api/portal/matters/:id/messages` | Portal: client messaging |
| POST | `/api/portal/matters/:id/payments` | Portal: simulated payment |
| GET | `/api/public/intake-forms/:slug` | Public: intake form |
| POST | `/api/public/intake-forms/:slug/submit` | Public: submit intake form |

---

## Production notes

- **Email**: Replace `sendNotification()` in `messageService.js` and `notificationService` stubs with a real transactional email provider (SendGrid, Postmark, etc.)
- **Stripe**: Replace `simulateGatewayCharge()` in `paymentService.js` with real Stripe `PaymentIntent` confirm calls; add Stripe webhook handler to process async events
- **File storage**: Replace local `fs.writeFileSync` in `documentService.js` with S3/GCS upload; update `downloadVersion` controller to serve from cloud storage
- **E-signature**: Integrate a real signing UI (PDF.js + canvas overlay, or a third-party provider) behind the existing `/sign/:token` flow; the audit trail and certificate generation are already wired
- **Reminders**: The `reminderScheduler` runs in-process with node-cron; for production, move to a separate worker or use a managed job queue (BullMQ, etc.)
- **Multi-tenancy**: The `firm` field is on every document and enforced in every query; the system is multi-tenant at rest

---

## Spec compliance summary

All 11 sections of the Mind2Matter Feature & Logic Specification are implemented:

| Section | Feature | Status |
|---|---|---|
| §1.1–1.3 | Lead/Client/Matter records + gated conversion | ✓ System-enforced |
| §1.4 | Matter record, configurable status | ✓ |
| §1.5 | Retainer tracking (partial collection supported) | ✓ |
| §1.6 | Immutable matter timeline | ✓ DB-layer pre-hooks |
| §1.7 | Auto-recomputed matter summary block | ✓ Recomputed on every timeline write |
| §1.8 | Custom fields (first-class, searchable) | ✓ |
| §2.1–2.2 | Web-embeddable intake form + conflict check | ✓ |
| §3.1–3.2 | Calendar + deadline reminders (per-interval docs) | ✓ node-cron scheduler |
| §4 | Immutable notes (supersession chain) | ✓ |
| §5.1–5.3 | Document versioning, tags, cross-folder search | ✓ |
| §6.1 | Rate resolution (3-level, snapshot at entry creation) | ✓ |
| §6.2 | Time entries + concurrent timers | ✓ |
| §6.3 | Fixed charges (billable/non-billable) | ✓ |
| §6.4 | Invoice lifecycle (draft→finalized→locked; adjustments) | ✓ |
| §7.1 | Client portal scoped to own data only | ✓ Middleware-enforced on every portal route |
| §7.2 | Per-matter message threads + read receipts | ✓ |
| §7.3 | Simulated Stripe payment flow | ✓ Modeled, swap-ready |
| §8.1–8.3 | E-signature (single-use link, audit trail, certificate, filing) | ✓ |
| §9.1–9.2 | Roles/permissions + firm branding | ✓ |
| §10.1–10.2 | Audit log append-only (DB-layer mutation blocking) | ✓ |
| §11 | Firm dashboard (5 live aggregation queries) | ✓ |
