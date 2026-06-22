import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Table, Badge, Button, PageHeader, Field, inputStyle } from '../../components/ui';
import Modal from '../../components/Modal';

const STATUS_TONE = {
  New: 'navy',
  Contacted: 'navy',
  'Engagement Sent': 'amber',
  Converted: 'forest',
  Declined: 'default',
  Lost: 'default',
};

export default function LeadsPage() {
  const [leads, setLeads] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const navigate = useNavigate();

  function refresh() {
    api.get('/leads').then((res) => setLeads(res.data));
  }

  useEffect(refresh, []);

  return (
    <div>
      <PageHeader
        title="Leads"
        subtitle="Intake submissions and manually-added prospects. No matter or billing exists until conversion."
        actions={<Button onClick={() => setShowCreate(true)}>+ New lead</Button>}
      />

      <Table
        columns={[
          { key: 'name', label: 'Name', render: (l) => `${l.firstName} ${l.lastName}` },
          { key: 'practiceArea', label: 'Practice area' },
          {
            key: 'status',
            label: 'Status',
            render: (l) => (
              <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <Badge tone={STATUS_TONE[l.status]}>{l.status}</Badge>
                {l.conflictFlag && <Badge tone="rust">Conflict</Badge>}
              </span>
            ),
          },
          { key: 'referralSource', label: 'Referral source' },
          { key: 'createdAt', label: 'Created', render: (l) => new Date(l.createdAt).toLocaleDateString() },
        ]}
        rows={leads}
        onRowClick={(l) => navigate(`/leads/${l._id}`)}
      />

      <CreateLeadModal open={showCreate} onClose={() => setShowCreate(false)} onCreated={refresh} />
    </div>
  );
}

function CreateLeadModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '', practiceArea: 'General',
    matterDescription: '', opposingParties: '', referralSource: '',
  });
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
      await api.post('/leads', {
        ...form,
        opposingParties: form.opposingParties.split(',').map((s) => s.trim()).filter(Boolean),
      });
      onCreated();
      onClose();
      setForm({ firstName: '', lastName: '', email: '', phone: '', practiceArea: 'General', matterDescription: '', opposingParties: '', referralSource: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create lead.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="New lead" width={520}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="First name">
            <input style={inputStyle} value={form.firstName} onChange={(e) => update('firstName', e.target.value)} required />
          </Field>
          <Field label="Last name">
            <input style={inputStyle} value={form.lastName} onChange={(e) => update('lastName', e.target.value)} required />
          </Field>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="Email">
            <input style={inputStyle} type="email" value={form.email} onChange={(e) => update('email', e.target.value)} />
          </Field>
          <Field label="Phone">
            <input style={inputStyle} value={form.phone} onChange={(e) => update('phone', e.target.value)} />
          </Field>
        </div>
        <Field label="Practice area">
          <input style={inputStyle} value={form.practiceArea} onChange={(e) => update('practiceArea', e.target.value)} />
        </Field>
        <Field label="Matter description">
          <textarea style={{ ...inputStyle, minHeight: 70 }} value={form.matterDescription} onChange={(e) => update('matterDescription', e.target.value)} />
        </Field>
        <Field label="Opposing party name(s), comma-separated">
          <input style={inputStyle} value={form.opposingParties} onChange={(e) => update('opposingParties', e.target.value)} placeholder="Checked against firm history for conflicts" />
        </Field>
        <Field label="Referral source">
          <input style={inputStyle} value={form.referralSource} onChange={(e) => update('referralSource', e.target.value)} />
        </Field>
        {error && <div style={{ color: 'var(--color-rust)', fontSize: 13.5 }}>{error}</div>}
        <Button type="submit" disabled={saving} style={{ marginTop: 4 }}>
          {saving ? 'Saving…' : 'Create lead'}
        </Button>
      </form>
    </Modal>
  );
}
