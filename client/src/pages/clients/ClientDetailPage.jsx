import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Card, Badge, PageHeader } from '../../components/ui';

export default function ClientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);

  useEffect(() => {
    api.get(`/clients/${id}`).then((res) => setClient(res.data));
  }, [id]);

  if (!client) return <div style={{ color: 'var(--color-slate-500)' }}>Loading…</div>;

  return (
    <div>
      <button onClick={() => navigate('/clients')} style={{ background: 'none', border: 'none', color: 'var(--color-slate-500)', fontSize: 13, marginBottom: 14 }}>
        ← Back to clients
      </button>

      <PageHeader title={`${client.firstName} ${client.lastName}`} subtitle={`${client.email} · ${client.phone}`} />

      <h3 style={{ fontSize: 15, marginBottom: 12 }}>Matters</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {client.matters.map((m) => (
          <Card
            key={m._id}
            style={{ padding: '14px 18px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            onClick={() => navigate(`/matters/${m._id}`)}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: 14.5 }}>{m.name}</div>
              <div style={{ fontSize: 12.5, color: 'var(--color-slate-500)' }}>{m.practiceArea}</div>
            </div>
            <Badge tone="navy">{m.status}</Badge>
          </Card>
        ))}
        {client.matters.length === 0 && <div style={{ color: 'var(--color-slate-500)', fontSize: 14 }}>No matters yet.</div>}
      </div>
    </div>
  );
}
