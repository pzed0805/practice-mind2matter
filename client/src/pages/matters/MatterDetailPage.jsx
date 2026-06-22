import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Card, Badge } from '../../components/ui';
import MatterTimelineTab from './tabs/MatterTimelineTab';
import MatterNotesTab from './tabs/MatterNotesTab';
import MatterDocumentsTab from './tabs/MatterDocumentsTab';
import MatterBillingTab from './tabs/MatterBillingTab';
import MatterMessagesTab from './tabs/MatterMessagesTab';

const TABS = ['Timeline', 'Notes', 'Documents', 'Billing', 'Messages'];
const RETAINER_TONE = { 'Not Collected': 'rust', 'Partially Collected': 'amber', Collected: 'forest' };

export default function MatterDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [matter, setMatter] = useState(null);
  const [tab, setTab] = useState('Timeline');

  function refresh() {
    api.get(`/matters/${id}`).then((res) => setMatter(res.data));
  }
  useEffect(refresh, [id]);

  if (!matter) return <div style={{ color: 'var(--color-slate-500)' }}>Loading…</div>;

  return (
    <div>
      <button onClick={() => navigate('/matters')} style={{ background: 'none', border: 'none', color: 'var(--color-slate-500)', fontSize: 13, marginBottom: 14 }}>
        ← Back to matters
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
        <div>
          <h1 style={{ fontSize: 24 }}>{matter.name}</h1>
          <div style={{ color: 'var(--color-slate-500)', fontSize: 14, marginTop: 4 }}>
            {matter.practiceArea} · {matter.clients?.map((c) => `${c.firstName} ${c.lastName}`).join(', ')} · {matter.responsibleAttorney?.name}
          </div>
        </div>
        <StatusControl matter={matter} onChanged={refresh} />
      </div>

      {/* Section 1.7 Matter Summary View - styled as a persistent "case file tab" */}
      <SummaryBlock matter={matter} onChanged={refresh} />

      <div style={{ display: 'flex', gap: 4, marginTop: 28, marginBottom: 18, borderBottom: '1px solid var(--color-border)' }}>
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '10px 16px',
              background: 'none',
              border: 'none',
              borderBottom: tab === t ? '2px solid var(--color-navy-700)' : '2px solid transparent',
              color: tab === t ? 'var(--color-navy-900)' : 'var(--color-slate-500)',
              fontWeight: 600,
              fontSize: 13.5,
              marginBottom: -1,
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Timeline' && <MatterTimelineTab matterId={id} />}
      {tab === 'Notes' && <MatterNotesTab matterId={id} onChanged={refresh} />}
      {tab === 'Documents' && <MatterDocumentsTab matterId={id} />}
      {tab === 'Billing' && <MatterBillingTab matter={matter} onChanged={refresh} />}
      {tab === 'Messages' && <MatterMessagesTab matterId={id} />}
    </div>
  );
}

function StatusControl({ matter, onChanged }) {
  const STATUSES = ['Intake', 'Active', 'Awaiting Client', 'Closed'];
  async function change(e) {
    await api.patch(`/matters/${matter._id}/status`, { status: e.target.value });
    onChanged();
  }
  return (
    <select
      value={matter.status}
      onChange={change}
      style={{ padding: '8px 12px', borderRadius: 7, border: '1px solid var(--color-border)', fontSize: 13.5, fontWeight: 600 }}
    >
      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}

function SummaryBlock({ matter, onChanged }) {
  const s = matter.summary || {};
  const [editingRetainer, setEditingRetainer] = useState(false);
  const [amount, setAmount] = useState(matter.retainer.amountCollected);

  async function saveRetainer() {
    await api.patch(`/matters/${matter._id}/retainer`, { amountCollected: Number(amount) });
    setEditingRetainer(false);
    onChanged();
  }

  return (
    <Card style={summaryStyles.card}>
      <div style={summaryStyles.tabStrip} />
      <div style={summaryStyles.grid}>
        <SummaryCell label="Status">
          <Badge tone="navy">{s.currentStatus}</Badge>
        </SummaryCell>

        <SummaryCell label="Retainer">
          {editingRetainer ? (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                style={{ width: 80, padding: '4px 6px', borderRadius: 4, border: '1px solid var(--color-border)', fontSize: 13 }}
              />
              <button onClick={saveRetainer} style={{ fontSize: 12, color: 'var(--color-forest)', background: 'none', border: 'none', fontWeight: 600 }}>Save</button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Badge tone={RETAINER_TONE[s.retainerCollectionStatus] || 'default'}>{s.retainerCollectionStatus}</Badge>
              <button onClick={() => setEditingRetainer(true)} style={{ fontSize: 11.5, color: 'var(--color-slate-500)', background: 'none', border: 'none' }}>
                ${matter.retainer.amountCollected} / ${matter.retainer.amountAgreed}
              </button>
            </div>
          )}
        </SummaryCell>

        <SummaryCell label="Last activity">
          {s.lastActivityAt ? new Date(s.lastActivityAt).toLocaleString() : '—'}
        </SummaryCell>

        <SummaryCell label="Next deadline">
          {s.nextDeadline?.title ? (
            <span>{s.nextDeadline.title} <span style={{ color: 'var(--color-slate-500)' }}>· {new Date(s.nextDeadline.dueDate).toLocaleDateString()}</span></span>
          ) : '—'}
        </SummaryCell>

        <SummaryCell label="Last client contact">
          {s.lastClientContact?.at ? (
            <span>{new Date(s.lastClientContact.at).toLocaleDateString()} <span style={{ color: 'var(--color-slate-500)' }}>· {s.lastClientContact.method}</span></span>
          ) : '—'}
        </SummaryCell>
      </div>
    </Card>
  );
}

function SummaryCell({ label, children }) {
  return (
    <div>
      <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--color-slate-500)', marginBottom: 5 }}>
        {label}
      </div>
      <div style={{ fontSize: 13.5, fontWeight: 500 }}>{children}</div>
    </div>
  );
}

const summaryStyles = {
  card: { position: 'relative', padding: '20px 24px 18px', overflow: 'hidden' },
  tabStrip: { position: 'absolute', top: 0, left: 0, right: 0, height: 4, background: 'linear-gradient(90deg, var(--color-navy-700), var(--color-forest))' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 18 },
};
