import { useEffect, useState } from 'react';
import api from '../../../services/api';
import { Card, Badge, Button, inputStyle } from '../../../components/ui';

const TAGS = ['Client Call', 'Internal', 'Research', 'Court Appearance', 'Other'];

export default function MatterNotesTab({ matterId, onChanged }) {
  const [notes, setNotes] = useState([]);
  const [body, setBody] = useState('');
  const [tag, setTag] = useState('Other');
  const [saving, setSaving] = useState(false);

  function refresh() {
    api.get('/notes', { params: { matterId } }).then((res) => setNotes(res.data));
  }
  useEffect(refresh, [matterId]);

  async function submit(e) {
    e.preventDefault();
    if (!body.trim()) return;
    setSaving(true);
    try {
      await api.post('/notes', { matterId, body, tag });
      setBody('');
      refresh();
      onChanged?.();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <Card style={{ padding: 16, marginBottom: 20 }}>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <textarea
            style={{ ...inputStyle, minHeight: 70 }}
            placeholder="Add a note…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <select style={{ ...inputStyle, width: 180 }} value={tag} onChange={(e) => setTag(e.target.value)}>
              {TAGS.map((t) => <option key={t}>{t}</option>)}
            </select>
            <Button type="submit" size="sm" disabled={saving}>{saving ? 'Saving…' : 'Add note'}</Button>
          </div>
        </form>
      </Card>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {notes.filter((n) => !n.supersededBy).map((note) => (
          <Card key={note._id} style={{ padding: '14px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <Badge>{note.tag}</Badge>
              <span style={{ fontSize: 12, color: 'var(--color-slate-500)' }}>
                {note.authoredBy?.name} · {new Date(note.createdAt).toLocaleString()}
                {note.previousVersion && ' (edited)'}
              </span>
            </div>
            <div style={{ fontSize: 14, color: 'var(--color-ink)', whiteSpace: 'pre-wrap' }}>{note.body}</div>
          </Card>
        ))}
        {notes.length === 0 && <div style={{ color: 'var(--color-slate-500)', fontSize: 14 }}>No notes yet.</div>}
      </div>
    </div>
  );
}
