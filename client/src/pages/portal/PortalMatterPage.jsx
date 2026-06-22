import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import portalApi from '../../services/portalApi';
import { Card, Badge, Button, inputStyle } from '../../components/ui';
import { usePortalAuth } from '../../context/PortalAuthContext';

const TABS = ['Overview', 'Documents', 'Invoices', 'Messages'];

export default function PortalMatterPage() {
  const { matterId } = useParams();
  const { logout } = usePortalAuth();
  const navigate = useNavigate();
  const [matter, setMatter] = useState(null);
  const [tab, setTab] = useState('Overview');

  useEffect(() => {
    portalApi.get(`/matters/${matterId}`).then((res) => setMatter(res.data));
  }, [matterId]);

  if (!matter) return <div style={{ padding: 40, color: 'var(--color-slate-500)' }}>Loading…</div>;

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '40px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <button onClick={() => navigate('/portal')} style={{ background: 'none', border: 'none', color: 'var(--color-slate-500)', fontSize: 13 }}>
          ← All matters
        </button>
        <button onClick={() => { logout(); navigate('/portal/login'); }} style={{ background: 'none', border: '1px solid var(--color-border)', borderRadius: 6, padding: '6px 12px', fontSize: 12.5 }}>
          Sign out
        </button>
      </div>

      <h1 style={{ fontSize: 24, marginTop: 12 }}>{matter.name}</h1>
      <Badge tone="navy">{matter.status}</Badge>

      <div style={{ display: 'flex', gap: 4, marginTop: 24, marginBottom: 20, borderBottom: '1px solid var(--color-border)' }}>
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '10px 16px', background: 'none', border: 'none',
              borderBottom: tab === t ? '2px solid var(--color-navy-700)' : '2px solid transparent',
              color: tab === t ? 'var(--color-navy-900)' : 'var(--color-slate-500)', fontWeight: 600, fontSize: 13.5, marginBottom: -1,
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && <OverviewTab matter={matter} />}
      {tab === 'Documents' && <DocumentsTab matterId={matterId} />}
      {tab === 'Invoices' && <InvoicesTab matterId={matterId} />}
      {tab === 'Messages' && <MessagesTab matterId={matterId} />}
    </div>
  );
}

function OverviewTab({ matter }) {
  const s = matter.summary || {};
  return (
    <Card style={{ padding: 20 }}>
      <Row label="Status" value={s.currentStatus} />
      <Row label="Opened" value={new Date(matter.openDate).toLocaleDateString()} />
      <Row label="Next deadline" value={s.nextDeadline?.title ? `${s.nextDeadline.title} (${new Date(s.nextDeadline.dueDate).toLocaleDateString()})` : '—'} />
    </Card>
  );
}
function Row({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
      <span style={{ fontSize: 13, color: 'var(--color-slate-500)' }}>{label}</span>
      <span style={{ fontSize: 13.5, fontWeight: 500 }}>{value}</span>
    </div>
  );
}

function DocumentsTab({ matterId }) {
  const [docs, setDocs] = useState([]);
  useEffect(() => { portalApi.get(`/matters/${matterId}/documents`).then((res) => setDocs(res.data)); }, [matterId]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {docs.map((d) => (
        <Card key={d._id} style={{ padding: '12px 16px' }}>
          <div style={{ fontWeight: 600, fontSize: 14 }}>{d.fileName}</div>
          <div style={{ fontSize: 12, color: 'var(--color-slate-500)' }}>Shared {new Date(d.sharedAt).toLocaleDateString()}</div>
        </Card>
      ))}
      {docs.length === 0 && <div style={{ color: 'var(--color-slate-500)', fontSize: 14 }}>No documents have been shared with you yet.</div>}
    </div>
  );
}

function InvoicesTab({ matterId }) {
  const [invoices, setInvoices] = useState([]);
  const [payingId, setPayingId] = useState(null);

  function refresh() {
    portalApi.get(`/matters/${matterId}/invoices`).then((res) => setInvoices(res.data));
  }
  useEffect(refresh, [matterId]);

  async function pay(invoiceId, amount) {
    setPayingId(invoiceId);
    try {
      await portalApi.post(`/matters/${matterId}/payments`, { amount, paymentType: 'InvoicePayment', invoiceId });
      refresh();
    } finally { setPayingId(null); }
  }

  const toneFor = (s) => (s === 'Paid' ? 'forest' : s === 'Overdue' ? 'rust' : 'amber');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {invoices.map((inv) => {
        const due = inv.total - inv.amountPaid;
        return (
          <Card key={inv._id} style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{inv.invoiceNumber}</div>
                <div style={{ fontSize: 12.5, color: 'var(--color-slate-500)' }}>Total ${inv.total} · Due ${due.toFixed(2)}</div>
              </div>
              <Badge tone={toneFor(inv.status)}>{inv.status}</Badge>
            </div>
            {due > 0 && (
              <Button size="sm" style={{ marginTop: 10 }} disabled={payingId === inv._id} onClick={() => pay(inv._id, due)}>
                {payingId === inv._id ? 'Processing…' : `Pay $${due.toFixed(2)}`}
              </Button>
            )}
          </Card>
        );
      })}
      {invoices.length === 0 && <div style={{ color: 'var(--color-slate-500)', fontSize: 14 }}>No invoices yet.</div>}
    </div>
  );
}

function MessagesTab({ matterId }) {
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  function refresh() {
    portalApi.get(`/matters/${matterId}/messages`).then((res) => setMessages(res.data));
  }
  useEffect(refresh, [matterId]);

  async function submit(e) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    try {
      await portalApi.post(`/matters/${matterId}/messages`, { body });
      setBody('');
      refresh();
    } finally { setSending(false); }
  }

  return (
    <div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
        {messages.map((m) => (
          <div key={m._id} style={{
            alignSelf: m.senderType === 'Client' ? 'flex-end' : 'flex-start',
            maxWidth: '75%',
            background: m.senderType === 'Client' ? 'var(--color-navy-700)' : '#fff',
            color: m.senderType === 'Client' ? '#fff' : 'var(--color-ink)',
            border: m.senderType === 'Client' ? 'none' : '1px solid var(--color-border)',
            borderRadius: 12, padding: '10px 14px',
          }}>
            <div style={{ fontSize: 14 }}>{m.body}</div>
            <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>{new Date(m.createdAt).toLocaleString()}</div>
          </div>
        ))}
        {messages.length === 0 && <div style={{ color: 'var(--color-slate-500)', fontSize: 14 }}>No messages yet.</div>}
      </div>
      <form onSubmit={submit} style={{ display: 'flex', gap: 8 }}>
        <input style={{ ...inputStyle, flex: 1 }} placeholder="Message your attorney…" value={body} onChange={(e) => setBody(e.target.value)} />
        <Button type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send'}</Button>
      </form>
    </div>
  );
}
