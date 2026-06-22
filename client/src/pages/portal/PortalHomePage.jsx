import { useNavigate } from 'react-router-dom';
import { usePortalAuth } from '../../context/PortalAuthContext';
import { Card } from '../../components/ui';

export default function PortalHomePage() {
  const { client, logout } = usePortalAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/portal/login');
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '48px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 24 }}>Welcome, {client.firstName}</h1>
          <p style={{ color: 'var(--color-slate-500)', fontSize: 14, marginTop: 4 }}>Select a matter to view documents, invoices, and messages.</p>
        </div>
        <button onClick={handleLogout} style={{ background: 'none', border: '1px solid var(--color-border)', borderRadius: 6, padding: '7px 14px', fontSize: 13 }}>
          Sign out
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {client.matters?.map((matterId) => (
          <Card
            key={matterId}
            style={{ padding: '16px 20px', cursor: 'pointer' }}
            onClick={() => navigate(`/portal/matters/${matterId}`)}
          >
            <div style={{ fontWeight: 600, fontSize: 15 }}>View matter</div>
            <div style={{ fontSize: 12.5, color: 'var(--color-slate-500)', marginTop: 2 }}>{matterId}</div>
          </Card>
        ))}
        {(!client.matters || client.matters.length === 0) && (
          <div style={{ color: 'var(--color-slate-500)', fontSize: 14 }}>No matters linked to your account yet.</div>
        )}
      </div>
    </div>
  );
}
