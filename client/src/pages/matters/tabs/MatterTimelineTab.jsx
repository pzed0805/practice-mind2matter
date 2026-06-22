import { useEffect, useState } from 'react';
import api from '../../../services/api';
import { Card, Badge } from '../../../components/ui';

const TYPE_ICON = {
  Note: '✎', DocumentUpload: '⎙', StatusChange: '↻', CalendarEvent: '◷',
  ClientCommunication: '☎', TimeEntry: '⏱', FixedCharge: '$', Invoice: '▤',
  Payment: '✓', ESignature: '✍', PortalMessage: '✉',
};

export default function MatterTimelineTab({ matterId }) {
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    api.get(`/matters/${matterId}/timeline`).then((res) => setEntries(res.data));
  }, [matterId]);

  return (
    <div>
      <p style={{ fontSize: 12.5, color: 'var(--color-slate-500)', marginBottom: 16 }}>
        Immutable, chronological record of all activity. Edits never overwrite history — they append a new entry.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {entries.map((e, i) => (
          <div key={e._id} style={{ display: 'flex', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 28 }}>
              <div style={timelineStyles.dot}>{TYPE_ICON[e.type] || '•'}</div>
              {i < entries.length - 1 && <div style={timelineStyles.line} />}
            </div>
            <Card style={{ padding: '12px 16px', marginBottom: 14, flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{e.title}</div>
                <div style={{ fontSize: 12, color: 'var(--color-slate-500)', whiteSpace: 'nowrap', marginLeft: 12 }}>
                  {new Date(e.createdAt).toLocaleString()}
                </div>
              </div>
              {e.description && <div style={{ fontSize: 13, color: 'var(--color-slate-700)', marginTop: 4 }}>{e.description}</div>}
              <div style={{ marginTop: 6, display: 'flex', gap: 6, alignItems: 'center' }}>
                <Badge>{e.type}</Badge>
                {e.isClientCommunication && <Badge tone="forest">Client comms</Badge>}
                {e.actor?.name && <span style={{ fontSize: 11.5, color: 'var(--color-slate-500)' }}>by {e.actor.name}</span>}
              </div>
            </Card>
          </div>
        ))}
        {entries.length === 0 && <div style={{ color: 'var(--color-slate-500)', fontSize: 14 }}>No activity logged yet.</div>}
      </div>
    </div>
  );
}

const timelineStyles = {
  dot: {
    width: 26, height: 26, borderRadius: '50%', background: 'var(--color-navy-700)', color: '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, flexShrink: 0,
  },
  line: { width: 2, flex: 1, background: 'var(--color-border)', marginTop: 2, marginBottom: 2 },
};
