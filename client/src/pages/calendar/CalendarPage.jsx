import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Card, Badge, Button, PageHeader, Field, inputStyle } from '../../components/ui';
import Modal from '../../components/Modal';

export default function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [showCreate, setShowCreate] = useState(false);

  function refresh() {
    api.get('/calendar-events').then((res) => setEvents(res.data));
  }
  useEffect(refresh, []);

  async function complete(id) {
    await api.patch(`/calendar-events/${id}/complete`);
    refresh();
  }

  const upcoming = events.filter((e) => !e.completed).sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
  const completed = events.filter((e) => e.completed);

  return (
    <div>
      <PageHeader title="Calendar & Deadlines" subtitle="Deadlines support configurable reminder intervals. Completed deadlines are retained, never deleted." actions={<Button onClick={() => setShowCreate(true)}>+ New event</Button>} />

      <h3 style={{ fontSize: 14, marginBottom: 10 }}>Upcoming</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 28 }}>
        {upcoming.map((e) => {
          const overdue = e.isDeadline && new Date(e.startAt) < new Date();
          return (
            <Card key={e._id} style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{e.title}</div>
                <div style={{ fontSize: 12.5, color: 'var(--color-slate-500)' }}>
                  {new Date(e.startAt).toLocaleString()} {e.matter?.name && `· ${e.matter.name}`}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {e.isDeadline && <Badge tone={overdue ? 'rust' : 'amber'}>{overdue ? 'Overdue deadline' : 'Deadline'}</Badge>}
                {e.isDeadline && <Button size="sm" variant="secondary" onClick={() => complete(e._id)}>Mark complete</Button>}
              </div>
            </Card>
          );
        })}
        {upcoming.length === 0 && <div style={{ color: 'var(--color-slate-500)', fontSize: 14 }}>Nothing scheduled.</div>}
      </div>

      {completed.length > 0 && (
        <>
          <h3 style={{ fontSize: 14, marginBottom: 10 }}>Completed (retained)</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {completed.map((e) => (
              <Card key={e._id} style={{ padding: '10px 16px', opacity: 0.7 }}>
                <div style={{ fontSize: 13.5 }}>{e.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--color-slate-500)' }}>
                  Completed {new Date(e.completedAt).toLocaleDateString()}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <CreateEventModal open={showCreate} onClose={() => setShowCreate(false)} onCreated={refresh} />
    </div>
  );
}

function CreateEventModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({
    title: '', description: '', startAt: '', isDeadline: false, reminderIntervalsDays: '30,14,7,1',
  });
  const [saving, setSaving] = useState(false);

  function update(field, value) { setForm((f) => ({ ...f, [field]: value })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/calendar-events', {
        ...form,
        reminderIntervalsDays: form.isDeadline
          ? form.reminderIntervalsDays.split(',').map((n) => Number(n.trim())).filter(Boolean)
          : [],
      });
      onCreated();
      onClose();
      setForm({ title: '', description: '', startAt: '', isDeadline: false, reminderIntervalsDays: '30,14,7,1' });
    } finally { setSaving(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title="New calendar event">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Field label="Title">
          <input style={inputStyle} value={form.title} onChange={(e) => update('title', e.target.value)} required />
        </Field>
        <Field label="Date & time">
          <input style={inputStyle} type="datetime-local" value={form.startAt} onChange={(e) => update('startAt', e.target.value)} required />
        </Field>
        <Field label="Description">
          <textarea style={{ ...inputStyle, minHeight: 60 }} value={form.description} onChange={(e) => update('description', e.target.value)} />
        </Field>
        <label style={{ display: 'flex', gap: 8, fontSize: 13.5, alignItems: 'center' }}>
          <input type="checkbox" checked={form.isDeadline} onChange={(e) => update('isDeadline', e.target.checked)} />
          Flag as deadline
        </label>
        {form.isDeadline && (
          <Field label="Reminder intervals (days before, comma-separated)">
            <input style={inputStyle} value={form.reminderIntervalsDays} onChange={(e) => update('reminderIntervalsDays', e.target.value)} />
          </Field>
        )}
        <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Create event'}</Button>
      </form>
    </Modal>
  );
}
