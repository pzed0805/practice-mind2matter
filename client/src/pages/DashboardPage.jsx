import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Card, Badge, PageHeader } from '../components/ui';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [scope, setScope] = useState('mine');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/dashboard', { params: { scope } }).then((res) => setData(res.data));
  }, [scope]);

  if (!data) return <div style={{ color: 'var(--color-slate-500)' }}>Loading dashboard…</div>;

  return (
    <div>
      <PageHeader
        title="Firm Dashboard"
        subtitle="A live view across overdue work, uncollected retainers, and stalled matters."
        actions={
          <div style={{ display: 'flex', border: '1px solid var(--color-border)', borderRadius: 7, overflow: 'hidden' }}>
            {['mine', 'firm'].map((s) => (
              <button
                key={s}
                onClick={() => setScope(s)}
                style={{
                  padding: '7px 14px',
                  fontSize: 13,
                  fontWeight: 600,
                  border: 'none',
                  background: scope === s ? 'var(--color-navy-700)' : '#fff',
                  color: scope === s ? '#fff' : 'var(--color-slate-700)',
                }}
              >
                {s === 'mine' ? 'My matters' : 'Whole firm'}
              </button>
            ))}
          </div>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 14, marginBottom: 32 }}>
        <StatTile label="Overdue deadlines" value={data.overdueDeadlines.length} tone="rust" />
        <StatTile label="Overdue invoices" value={data.overdueInvoices.length} tone="amber" />
        <StatTile label="Retainers uncollected" value={data.uncollectedRetainers.length} tone="amber" />
        <StatTile label="Inactive matters" value={data.inactiveMatters.length} tone="default" />
        <StatTile label="Pending leads" value={data.pendingLeads.length} tone="navy" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <DashboardSection title="Overdue deadlines">
          {data.overdueDeadlines.length === 0 ? (
            <Empty text="No overdue deadlines. Nicely done." />
          ) : (
            data.overdueDeadlines.map((d) => (
              <Row
                key={d._id}
                onClick={() => d.matter && navigate(`/matters/${d.matter._id}`)}
                left={d.title}
                right={<Badge tone="rust">{d.daysOverdue}d overdue</Badge>}
                sub={d.matter?.name}
              />
            ))
          )}
        </DashboardSection>

        <DashboardSection title="Overdue invoices">
          {data.overdueInvoices.length === 0 ? (
            <Empty text="No overdue invoices." />
          ) : (
            data.overdueInvoices.map((inv) => (
              <Row
                key={inv._id}
                onClick={() => navigate(`/billing`)}
                left={inv.invoiceNumber}
                right={<Badge tone="amber">${(inv.total - inv.amountPaid).toFixed(2)} due</Badge>}
                sub={`${inv.client?.firstName} ${inv.client?.lastName} — ${inv.matter?.name}`}
              />
            ))
          )}
        </DashboardSection>

        <DashboardSection title="Retainer not collected">
          {data.uncollectedRetainers.length === 0 ? (
            <Empty text="All retainers with logged time are collected." />
          ) : (
            data.uncollectedRetainers.map((m) => (
              <Row
                key={m._id}
                onClick={() => navigate(`/matters/${m._id}`)}
                left={m.name}
                right={<Badge tone="amber">${m.retainer.amountAgreed - m.retainer.amountCollected} short</Badge>}
              />
            ))
          )}
        </DashboardSection>

        <DashboardSection title="Inactive matters">
          {data.inactiveMatters.length === 0 ? (
            <Empty text="Every open matter has recent activity." />
          ) : (
            data.inactiveMatters.map((m) => (
              <Row
                key={m._id}
                onClick={() => navigate(`/matters/${m._id}`)}
                left={m.name}
                right={<Badge>{m.status}</Badge>}
                sub={m.summary?.lastActivityAt ? `Last activity ${new Date(m.summary.lastActivityAt).toLocaleDateString()}` : 'No activity logged'}
              />
            ))
          )}
        </DashboardSection>
      </div>

      <div style={{ marginTop: 20 }}>
        <DashboardSection title="Pending leads awaiting review">
          {data.pendingLeads.length === 0 ? (
            <Empty text="Lead queue is clear." />
          ) : (
            data.pendingLeads.map((l) => (
              <Row
                key={l._id}
                onClick={() => navigate('/leads')}
                left={`${l.firstName} ${l.lastName}`}
                right={<Badge tone="navy">{l.status}</Badge>}
                sub={l.practiceArea}
              />
            ))
          )}
        </DashboardSection>
      </div>
    </div>
  );
}

function StatTile({ label, value, tone }) {
  const colorMap = { rust: 'var(--color-rust)', amber: 'var(--color-amber)', navy: 'var(--color-navy-700)', default: 'var(--color-ink)' };
  return (
    <Card style={{ padding: '16px 18px' }}>
      <div style={{ fontSize: 26, fontFamily: 'var(--font-display)', fontWeight: 700, color: colorMap[tone] }}>{value}</div>
      <div style={{ fontSize: 12.5, color: 'var(--color-slate-500)', marginTop: 2, fontWeight: 500 }}>{label}</div>
    </Card>
  );
}

function DashboardSection({ title, children }) {
  return (
    <Card style={{ padding: '18px 20px' }}>
      <h3 style={{ fontSize: 15, marginBottom: 12 }}>{title}</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{children}</div>
    </Card>
  );
}

function Row({ left, right, sub, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '9px 8px',
        borderRadius: 6,
        cursor: onClick ? 'pointer' : 'default',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = '#FAFAF8')}
      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
    >
      <div>
        <div style={{ fontSize: 14, fontWeight: 500 }}>{left}</div>
        {sub && <div style={{ fontSize: 12.5, color: 'var(--color-slate-500)' }}>{sub}</div>}
      </div>
      {right}
    </div>
  );
}

function Empty({ text }) {
  return <div style={{ fontSize: 13.5, color: 'var(--color-slate-500)', padding: '6px 8px' }}>{text}</div>;
}
