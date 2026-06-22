import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button, Field, inputStyle } from '../components/ui';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('attorney@demolawfirm.test');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.shell}>
      <div style={styles.card}>
        <div style={styles.brandMark}>P365</div>
        <h1 style={{ fontSize: 22, marginBottom: 4 }}>Sign in to Practice365</h1>
        <p style={{ color: 'var(--color-slate-500)', fontSize: 14, marginBottom: 24 }}>
          Practice management for solo and small firms.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Field label="Email">
            <input style={inputStyle} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label="Password">
            <input style={inputStyle} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          {error && <div style={{ color: 'var(--color-rust)', fontSize: 13.5 }}>{error}</div>}
          <Button type="submit" disabled={loading} style={{ marginTop: 6 }}>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <div style={{ marginTop: 20, fontSize: 13, color: 'var(--color-slate-500)', textAlign: 'center' }}>
          New firm? <Link to="/register" style={{ color: 'var(--color-navy-700)', fontWeight: 600 }}>Set up your firm</Link>
        </div>
        <div style={{ marginTop: 8, fontSize: 12.5, color: 'var(--color-slate-500)', textAlign: 'center' }}>
          Client?{' '}
          <Link to="/portal/login" style={{ color: 'var(--color-navy-700)', fontWeight: 600 }}>
            Go to client portal
          </Link>
        </div>
      </div>
    </div>
  );
}

const styles = {
  shell: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--color-bg)',
  },
  card: {
    width: 380,
    background: '#fff',
    border: '1px solid var(--color-border)',
    borderRadius: 12,
    padding: '32px 30px',
    boxShadow: 'var(--shadow-card)',
  },
  brandMark: {
    fontFamily: 'var(--font-mono)',
    fontWeight: 600,
    fontSize: 13,
    background: 'var(--color-forest)',
    color: '#fff',
    padding: '3px 7px',
    borderRadius: 4,
    display: 'inline-block',
    marginBottom: 18,
  },
};
