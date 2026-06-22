import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Card, Badge, Button, Field, inputStyle } from '../../components/ui';
import Modal from '../../components/Modal';

const STATUS_TONE = {
  New: 'navy', Contacted: 'navy', 'Engagement Sent': 'amber',
  Converted: 'forest', Declined: 'default', Lost: 'default',
};

export default function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState(null);
  const [showSend, setShowSend] = useState(false);
  const [showManual, setShowManual] = useState(false);

  function refresh() {
    api.get(`/leads/${id}`).then((res) => setLead(res.data));
  }
  useEffect(refresh, [id]);

  if (!lead) return <div style={{ color: 'var(--color-slate-500)' }}>Loading…</div>;

  async function setStatus(status) {
    await api.patch(`/leads/${id}`, { status });
    refresh();
  }

  return (
    <div>
      <button onClick={() => navigate('/leads')} style={{ background: 'none', border: 'none', color: 'var(--color-slate-500)', fontSize: 13, marginBottom: 14 }}>
        ← Back to leads
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
            <h1 style={{ fontSize: 24 }}>{lead.firstName} {lead.lastName}</h1>
            <Badge tone={STATUS_TONE[lead.status]}>{lead.status}</Badge>
            {lead.conflictFlag && <Badge tone="rust">Conflict flagged</Badge>}
          </div>
          <div style={{ color: 'var(--color-slate-500)', fontSize: 14 }}>{lead.practiceArea} · {lead.email} · {lead.phone}</div>
        </div>

        {lead.status !== 'Converted' && (
          <div style={{ display: 'flex', gap: 8 }}>
            {lead.status === 'New' && <Button variant="secondary" onClick={() => setStatus('Contacted')}>Mark contacted</Button>}
            {lead.status !== 'Declined' && lead.status !== 'Lost' && (
              <Button variant="secondary" onClick={() => setStatus('Declined')}>Decline</Button>
            )}
            {lead.status !== 'Engagement Sent' && (
              <Button onClick={() => setShowSend(true)}>Send engagement letter</Button>
            )}
            {lead.status === 'Engagement Sent' && (
              <Button variant="secondary" onClick={() => setShowManual(true)}>Mark signed outside system</Button>
            )}
          </div>
        )}
      </div>

      {lead.conflictFlag && (
        <Card style={{ padding: 16, marginBottom: 20, background: 'var(--color-rust-soft)', border: '1px solid #E8C4B5' }}>
          <strong style={{ color: 'var(--color-rust)', fontSize: 13.5 }}>Conflict check flagged this lead:</strong>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 13.5, color: 'var(--color-rust)' }}>
            {lead.conflictDetails.map((d, i) => <li key={i}>{d}</li>)}
          </ul>
        </Card>
      )}

      {lead.status === 'Converted' && (
        <Card style={{ padding: 16, marginBottom: 20, background: 'var(--color-forest-soft)', border: '1px solid #BFE0D0' }}>
          <strong style={{ color: 'var(--color-forest)', fontSize: 13.5 }}>
            Converted on {new Date(lead.convertedAt).toLocaleDateString()}.
          </strong>{' '}
          <a onClick={() => navigate(`/matters/${lead.convertedMatter?._id}`)} style={{ color: 'var(--color-forest)', fontWeight: 600, cursor: 'pointer' }}>
            View matter →
          </a>
        </Card>
      )}

      <Card style={{ padding: 20 }}>
        <h3 style={{ fontSize: 14, marginBottom: 10 }}>Matter description</h3>
        <p style={{ fontSize: 14, color: 'var(--color-slate-700)', lineHeight: 1.6 }}>{lead.matterDescription || '—'}</p>
        {lead.opposingParties?.length > 0 && (
          <>
            <h3 style={{ fontSize: 14, margin: '16px 0 8px' }}>Opposing parties</h3>
            <p style={{ fontSize: 14, color: 'var(--color-slate-700)' }}>{lead.opposingParties.join(', ')}</p>
          </>
        )}
        <h3 style={{ fontSize: 14, margin: '16px 0 8px' }}>Referral source</h3>
        <p style={{ fontSize: 14, color: 'var(--color-slate-700)' }}>{lead.referralSource || '—'}</p>
      </Card>

      <SendEngagementModal open={showSend} onClose={() => setShowSend(false)} leadId={id} onSent={refresh} />
      <ManualSignModal open={showManual} onClose={() => setShowManual(false)} leadId={id} lead={lead} onConverted={(result) => navigate(`/matters/${result.matter._id}`)} />
    </div>
  );
}

function SendEngagementModal({ open, onClose, leadId, onSent }) {
  const [label, setLabel] = useState('Engagement Letter');
  const [saving, setSaving] = useState(false);

  async function handleSend() {
    setSaving(true);
    try {
      await api.post(`/leads/${leadId}/send-engagement-letter`, { documentLabel: label });
      onSent();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Send engagement letter">
      <p style={{ fontSize: 13.5, color: 'var(--color-slate-500)', marginBottom: 14 }}>
        Generates a single-use signing link. The Lead moves to "Engagement Sent" and stays there until the
        signature event converts it to a Client + Matter.
      </p>
      <Field label="Document label">
        <input style={inputStyle} value={label} onChange={(e) => setLabel(e.target.value)} />
      </Field>
      <Button onClick={handleSend} disabled={saving} style={{ marginTop: 14 }}>
        {saving ? 'Sending…' : 'Send for signature'}
      </Button>
    </Modal>
  );
}

function ManualSignModal({ open, onClose, leadId, lead, onConverted }) {
  const [form, setForm] = useState({ matterName: '', practiceArea: lead?.practiceArea || '', retainerAmountAgreed: 0, billingType: 'Hourly' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data } = await api.post(`/leads/${leadId}/mark-engagement-signed-manually`, form);
      onConverted(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not convert lead.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Mark engagement signed outside the system">
      <p style={{ fontSize: 13.5, color: 'var(--color-slate-500)', marginBottom: 14 }}>
        Attorney attestation that the engagement letter was executed outside Practice365 (e.g. wet-ink
        signature). This immediately converts the Lead to a Client and opens the Matter.
      </p>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Field label="Matter name">
          <input style={inputStyle} value={form.matterName} onChange={(e) => update('matterName', e.target.value)} placeholder={`${lead?.firstName} ${lead?.lastName} - ${lead?.practiceArea}`} />
        </Field>
        <Field label="Practice area">
          <input style={inputStyle} value={form.practiceArea} onChange={(e) => update('practiceArea', e.target.value)} />
        </Field>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="Retainer agreed ($)">
            <input style={inputStyle} type="number" value={form.retainerAmountAgreed} onChange={(e) => update('retainerAmountAgreed', Number(e.target.value))} />
          </Field>
          <Field label="Billing type">
            <select style={inputStyle} value={form.billingType} onChange={(e) => update('billingType', e.target.value)}>
              <option>Hourly</option>
              <option>FlatFee</option>
              <option>Contingency</option>
            </select>
          </Field>
        </div>
        {error && <div style={{ color: 'var(--color-rust)', fontSize: 13.5 }}>{error}</div>}
        <Button type="submit" disabled={saving} style={{ marginTop: 4 }}>
          {saving ? 'Converting…' : 'Confirm signed & convert'}
        </Button>
      </form>
    </Modal>
  );
}
