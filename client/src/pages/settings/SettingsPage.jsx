import { useEffect, useState } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Card, Badge, Button, PageHeader, Field, inputStyle } from '../../components/ui';
import Modal from '../../components/Modal';

export default function SettingsPage() {
  const { user } = useAuth();
  const [firm, setFirm] = useState(null);
  const [users, setUsers] = useState([]);
  const [showInvite, setShowInvite] = useState(false);
  const [showRate, setShowRate] = useState(false);

  function refresh() {
    api.get('/firm').then((res) => setFirm(res.data));
    api.get('/users').then((res) => setUsers(res.data));
  }
  useEffect(refresh, []);

  async function togglePermission(userId, key, value) {
    await api.patch(`/users/${userId}/permissions`, { permissions: { [key]: value } });
    refresh();
  }

  if (!firm) return <div style={{ color: 'var(--color-slate-500)' }}>Loading…</div>;

  return (
    <div>
      <PageHeader title="Firm Settings" subtitle={firm.name} />

      <Card style={{ padding: 20, marginBottom: 24 }}>
        <h3 style={{ fontSize: 15, marginBottom: 12 }}>Practice areas</h3>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {firm.practiceAreas.map((p) => <Badge key={p} tone="navy">{p}</Badge>)}
        </div>
      </Card>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ fontSize: 15 }}>Users & permissions</h3>
        {user.role === 'Attorney' && (
          <div style={{ display: 'flex', gap: 8 }}>
            <Button size="sm" variant="secondary" onClick={() => setShowRate(true)}>Set attorney rate</Button>
            <Button size="sm" onClick={() => setShowInvite(true)}>+ Add user</Button>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {users.map((u) => (
          <Card key={u._id} style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{u.name}</div>
                <div style={{ fontSize: 12.5, color: 'var(--color-slate-500)' }}>{u.email}</div>
              </div>
              <Badge tone={u.role === 'Attorney' ? 'forest' : 'navy'}>{u.role}</Badge>
            </div>
            {u.role === 'Staff' && (
              <div style={{ display: 'flex', gap: 16, marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--color-border)' }}>
                {['viewBillingRates', 'viewTrustFinancialDetail', 'manageFirmSettings'].map((key) => (
                  <label key={key} style={{ display: 'flex', gap: 6, fontSize: 12.5, alignItems: 'center', color: 'var(--color-slate-700)' }}>
                    <input
                      type="checkbox"
                      checked={u.permissions[key]}
                      onChange={(e) => togglePermission(u._id, key, e.target.checked)}
                      disabled={user.role !== 'Attorney'}
                    />
                    {key === 'viewBillingRates' ? 'View billing rates' : key === 'viewTrustFinancialDetail' ? 'View trust financial detail' : 'Manage firm settings'}
                  </label>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>

      <InviteUserModal open={showInvite} onClose={() => setShowInvite(false)} onCreated={refresh} />
      <SetRateModal open={showRate} onClose={() => setShowRate(false)} users={users.filter((u) => u.role === 'Attorney')} />
    </div>
  );
}

function InviteUserModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Staff' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function update(field, value) { setForm((f) => ({ ...f, [field]: value })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      await api.post('/users', form);
      onCreated(); onClose();
      setForm({ name: '', email: '', password: '', role: 'Staff' });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add user.');
    } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add user">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Field label="Name">
          <input style={inputStyle} value={form.name} onChange={(e) => update('name', e.target.value)} required />
        </Field>
        <Field label="Email">
          <input style={inputStyle} type="email" value={form.email} onChange={(e) => update('email', e.target.value)} required />
        </Field>
        <Field label="Temporary password">
          <input style={inputStyle} type="password" value={form.password} onChange={(e) => update('password', e.target.value)} required minLength={6} />
        </Field>
        <Field label="Role">
          <select style={inputStyle} value={form.role} onChange={(e) => update('role', e.target.value)}>
            <option value="Staff">Staff / Paralegal</option>
            <option value="Attorney">Attorney</option>
          </select>
        </Field>
        {error && <div style={{ color: 'var(--color-rust)', fontSize: 13.5 }}>{error}</div>}
        <Button type="submit" disabled={saving}>{saving ? 'Adding…' : 'Add user'}</Button>
      </form>
    </Modal>
  );
}

function SetRateModal({ open, onClose, users }) {
  const [attorneyId, setAttorneyId] = useState('');
  const [rate, setRate] = useState(300);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/billing/rates/attorney-default', { attorneyId, rate });
      onClose();
    } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="Set firm-wide default rate">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Field label="Attorney">
          <select style={inputStyle} value={attorneyId} onChange={(e) => setAttorneyId(e.target.value)} required>
            <option value="">Select…</option>
            {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
          </select>
        </Field>
        <Field label="Rate ($/hr)">
          <input style={inputStyle} type="number" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
        </Field>
        <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Set rate'}</Button>
      </form>
    </Modal>
  );
}
