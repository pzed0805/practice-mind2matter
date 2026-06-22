import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePortalAuth } from '../../context/PortalAuthContext';

export default function PortalLoginPage() {
  const { login } = usePortalAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/portal');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-bg)' }}>
      <div style={{ width: 380, background: '#fff', border: '1px solid var(--color-border)', borderRadius: 12, padding: '32px 30px', boxShadow: 'var(--shadow-card)' }}>
        <h1 style={{ fontSize: 22, marginBottom: 4 }}>Client Portal</h1>
        <p style={{ color: 'var(--color-slate-500)', fontSize: 14, marginBottom: 24 }}>Sign in to view your matter, documents, and invoices.</p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
            Email
            <input
              style={{ padding: '9px 11px', borderRadius: 6, border: '1px solid var(--color-border)', fontSize: 14 }}
              type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 }}>
            Password
            <input
              style={{ padding: '9px 11px', borderRadius: 6, border: '1px solid var(--color-border)', fontSize: 14 }}
              type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
            />
          </label>
          {error && <div style={{ color: 'var(--color-rust)', fontSize: 13.5 }}>{error}</div>}
          <button
            type="submit"
            disabled={loading}
            style={{ background: 'var(--color-navy-700)', color: '#fff', border: 'none', borderRadius: 6, padding: '10px 16px', fontWeight: 600, fontSize: 14, marginTop: 6 }}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}
