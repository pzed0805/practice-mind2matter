import { useEffect, useState } from 'react';
import api from '../../../services/api';
import { Card, Badge, Button, Field, inputStyle } from '../../../components/ui';
import Modal from '../../../components/Modal';

export default function MatterBillingTab({ matter, onChanged }) {
  const [timeEntries, setTimeEntries] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [showChargeModal, setShowChargeModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);

  function refresh() {
    api.get('/billing/time-entries', { params: { matterId: matter._id } }).then((res) => setTimeEntries(res.data));
    api.get('/invoices', { params: { matterId: matter._id } }).then((res) => setInvoices(res.data));
  }
  useEffect(refresh, [matter._id]);

  async function finalize(invoiceId) {
    await api.post(`/invoices/${invoiceId}/finalize`);
    refresh();
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <Button size="sm" onClick={() => setShowTimeModal(true)}>+ Time entry</Button>
        <Button size="sm" variant="secondary" onClick={() => setShowChargeModal(true)}>+ Fixed charge</Button>
        <Button size="sm" variant="secondary" onClick={() => setShowInvoiceModal(true)}>Generate invoice</Button>
      </div>

      <h3 style={{ fontSize: 14, marginBottom: 10 }}>Unbilled time entries</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 24 }}>
        {timeEntries.filter((t) => t.billingStatus === 'Unbilled').map((t) => (
          <Card key={t._id} style={{ padding: '10px 16px', display: 'flex', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 500 }}>{t.clientFacingDescription}</div>
              <div style={{ fontSize: 12, color: 'var(--color-slate-500)' }}>
                {new Date(t.date).toLocaleDateString()} · {(t.durationMinutes / 60).toFixed(2)}h
                {t.lineAmount != null && ` · $${t.lineAmount} (${t.rateSource})`}
              </div>
            </div>
            {!t.generatesCharge && <Badge>Flat-fee matter (not billed)</Badge>}
          </Card>
        ))}
        {timeEntries.filter((t) => t.billingStatus === 'Unbilled').length === 0 && (
          <div style={{ color: 'var(--color-slate-500)', fontSize: 13.5 }}>No unbilled time.</div>
        )}
      </div>

      <h3 style={{ fontSize: 14, marginBottom: 10 }}>Invoices</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {invoices.map((inv) => (
          <Card key={inv._id} style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{inv.invoiceNumber}</div>
              <div style={{ fontSize: 12, color: 'var(--color-slate-500)' }}>
                {new Date(inv.periodStart).toLocaleDateString()} – {new Date(inv.periodEnd).toLocaleDateString()} · ${inv.total}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Badge tone={inv.status === 'Paid' ? 'forest' : inv.status === 'Draft' ? 'default' : inv.status === 'Overdue' ? 'rust' : 'amber'}>{inv.status}</Badge>
              {inv.status === 'Draft' && <Button size="sm" onClick={() => finalize(inv._id)}>Finalize & send</Button>}
            </div>
          </Card>
        ))}
        {invoices.length === 0 && <div style={{ color: 'var(--color-slate-500)', fontSize: 13.5 }}>No invoices yet.</div>}
      </div>

      <TimeEntryModal open={showTimeModal} onClose={() => setShowTimeModal(false)} matterId={matter._id} onSaved={() => { refresh(); onChanged?.(); }} />
      <FixedChargeModal open={showChargeModal} onClose={() => setShowChargeModal(false)} matterId={matter._id} onSaved={() => { refresh(); onChanged?.(); }} />
      <InvoiceModal open={showInvoiceModal} onClose={() => setShowInvoiceModal(false)} matterId={matter._id} onSaved={() => { refresh(); onChanged?.(); }} />
    </div>
  );
}

function TimeEntryModal({ open, onClose, matterId, onSaved }) {
  const [form, setForm] = useState({ date: new Date().toISOString().slice(0, 10), durationMinutes: 30, clientFacingDescription: '', internalNote: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function update(field, value) { setForm((f) => ({ ...f, [field]: value })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      await api.post('/billing/time-entries', { matterId, ...form });
      onSaved(); onClose();
      setForm({ date: new Date().toISOString().slice(0, 10), durationMinutes: 30, clientFacingDescription: '', internalNote: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not log time.');
    } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Log time entry">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="Date">
            <input style={inputStyle} type="date" value={form.date} onChange={(e) => update('date', e.target.value)} />
          </Field>
          <Field label="Duration (minutes)">
            <input style={inputStyle} type="number" value={form.durationMinutes} onChange={(e) => update('durationMinutes', Number(e.target.value))} />
          </Field>
        </div>
        <Field label="Client-facing description">
          <textarea style={{ ...inputStyle, minHeight: 60 }} value={form.clientFacingDescription} onChange={(e) => update('clientFacingDescription', e.target.value)} required />
        </Field>
        <Field label="Internal note (never shown to client)">
          <textarea style={{ ...inputStyle, minHeight: 50 }} value={form.internalNote} onChange={(e) => update('internalNote', e.target.value)} />
        </Field>
        {error && <div style={{ color: 'var(--color-rust)', fontSize: 13.5 }}>{error}</div>}
        <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Log time'}</Button>
      </form>
    </Modal>
  );
}

function FixedChargeModal({ open, onClose, matterId, onSaved }) {
  const [form, setForm] = useState({ amount: 0, clientFacingDescription: '', internalNote: '', billable: true });
  const [saving, setSaving] = useState(false);

  function update(field, value) { setForm((f) => ({ ...f, [field]: value })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/fixed-charges', { matterId, ...form });
      onSaved(); onClose();
      setForm({ amount: 0, clientFacingDescription: '', internalNote: '', billable: true });
    } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add fixed charge">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Field label="Amount ($)">
          <input style={inputStyle} type="number" step="0.01" value={form.amount} onChange={(e) => update('amount', Number(e.target.value))} required />
        </Field>
        <Field label="Client-facing description">
          <input style={inputStyle} value={form.clientFacingDescription} onChange={(e) => update('clientFacingDescription', e.target.value)} required />
        </Field>
        <Field label="Internal note">
          <input style={inputStyle} value={form.internalNote} onChange={(e) => update('internalNote', e.target.value)} />
        </Field>
        <label style={{ display: 'flex', gap: 8, fontSize: 13.5, alignItems: 'center' }}>
          <input type="checkbox" checked={form.billable} onChange={(e) => update('billable', e.target.checked)} />
          Billable (flows into next invoice)
        </label>
        <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Add charge'}</Button>
      </form>
    </Modal>
  );
}

function InvoiceModal({ open, onClose, matterId, onSaved }) {
  const [form, setForm] = useState({
    periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
    periodEnd: new Date().toISOString().slice(0, 10),
    dueDate: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function update(field, value) { setForm((f) => ({ ...f, [field]: value })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      await api.post('/invoices/generate-draft', { matterId, ...form });
      onSaved(); onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not generate invoice.');
    } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Generate draft invoice">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p style={{ fontSize: 13, color: 'var(--color-slate-500)', margin: 0 }}>
          Pulls all unbilled time entries and billable fixed charges in this date range.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="Period start">
            <input style={inputStyle} type="date" value={form.periodStart} onChange={(e) => update('periodStart', e.target.value)} />
          </Field>
          <Field label="Period end">
            <input style={inputStyle} type="date" value={form.periodEnd} onChange={(e) => update('periodEnd', e.target.value)} />
          </Field>
        </div>
        <Field label="Due date">
          <input style={inputStyle} type="date" value={form.dueDate} onChange={(e) => update('dueDate', e.target.value)} />
        </Field>
        {error && <div style={{ color: 'var(--color-rust)', fontSize: 13.5 }}>{error}</div>}
        <Button type="submit" disabled={saving}>{saving ? 'Generating…' : 'Generate draft'}</Button>
      </form>
    </Modal>
  );
}
