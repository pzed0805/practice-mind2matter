import { useEffect, useState } from 'react';
import api from '../../../services/api';
import { Badge, Button, inputStyle } from '../../../components/ui';

export default function MatterMessagesTab({ matterId }) {
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  function refresh() {
    api.get(`/matters/${matterId}/messages`).then((res) => setMessages(res.data));
  }
  useEffect(refresh, [matterId]);

  async function submit(e) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    try {
      await api.post(`/matters/${matterId}/messages`, { body });
      setBody('');
      refresh();
    } finally { setSending(false); }
  }

  return (
    <div>
      <p style={{ fontSize: 12.5, color: 'var(--color-slate-500)', marginBottom: 16 }}>
        Two-way thread tied to this matter. The client is notified by email (preview only) and replies here.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
        {messages.map((m) => (
          <div
            key={m._id}
            style={{
              alignSelf: m.senderType === 'User' ? 'flex-end' : 'flex-start',
              maxWidth: '70%',
              background: m.senderType === 'User' ? 'var(--color-navy-700)' : '#fff',
              color: m.senderType === 'User' ? '#fff' : 'var(--color-ink)',
              border: m.senderType === 'User' ? 'none' : '1px solid var(--color-border)',
              borderRadius: 12,
              padding: '10px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div style={{ fontSize: 14 }}>{m.body}</div>
            <div style={{ fontSize: 11, opacity: 0.7, display: 'flex', gap: 6, alignItems: 'center' }}>
              {new Date(m.createdAt).toLocaleString()}
              <Badge tone={m.status === 'Read' ? 'forest' : 'default'}>{m.status}</Badge>
            </div>
          </div>
        ))}
        {messages.length === 0 && <div style={{ color: 'var(--color-slate-500)', fontSize: 14 }}>No messages yet.</div>}
      </div>

      <form onSubmit={submit} style={{ display: 'flex', gap: 8 }}>
        <input style={{ ...inputStyle, flex: 1 }} placeholder="Write a message to the client…" value={body} onChange={(e) => setBody(e.target.value)} />
        <Button type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send'}</Button>
      </form>
    </div>
  );
}
