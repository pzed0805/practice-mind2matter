import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button, Field, inputStyle } from '../components/ui';

export default function RegisterFirmPage() {
  const { registerFirm } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ firmName: '', name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await registerFirm(form);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.shell}>
      <div style={styles.card}>
        <h1 style={{ fontSize: 22, marginBottom: 4 }}>Set up your firm</h1>
        <p style={{ color: 'var(--color-slate-500)', fontSize: 14, marginBottom: 24 }}>
          Creates your firm and the first Attorney account.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Field label="Firm name">
            <input style={inputStyle} value={form.firmName} onChange={(e) => update('firmName', e.target.value)} required />
          </Field>
          <Field label="Your name">
            <input style={inputStyle} value={form.name} onChange={(e) => update('name', e.target.value)} required />
          </Field>
          <Field label="Email">
            <input style={inputStyle} type="email" value={form.email} onChange={(e) => update('email', e.target.value)} required />
          </Field>
          <Field label="Password">
            <input style={inputStyle} type="password" value={form.password} onChange={(e) => update('password', e.target.value)} required minLength={6} />
          </Field>
          {error && <div style={{ color: 'var(--color-rust)', fontSize: 13.5 }}>{error}</div>}
          <Button type="submit" disabled={loading} style={{ marginTop: 6 }}>
            {loading ? 'Creating…' : 'Create firm'}
          </Button>
        </form>

        <div style={{ marginTop: 20, fontSize: 13, color: 'var(--color-slate-500)', textAlign: 'center' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--color-navy-700)', fontWeight: 600 }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}

const styles = {
  shell: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-bg)' },
  card: { width: 380, background: '#fff', border: '1px solid var(--color-border)', borderRadius: 12, padding: '32px 30px', boxShadow: 'var(--shadow-card)' },
};
