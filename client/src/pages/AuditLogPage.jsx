import { useEffect, useState } from 'react';
import api from '../services/api';
import { Table, Badge, PageHeader, inputStyle } from '../components/ui';

export default function AuditLogPage() {
  const [entries, setEntries] = useState([]);
  const [actionType, setActionType] = useState('');

  useEffect(() => {
    api.get('/audit-log', { params: actionType ? { actionType } : {} }).then((res) => setEntries(res.data));
  }, [actionType]);

  return (
    <div>
      <PageHeader
        title="Audit Log"
        subtitle="Firm-wide, unfiltered, append-only. No entry can ever be edited or deleted, including by administrators."
        actions={
          <select style={{ ...inputStyle, width: 200 }} value={actionType} onChange={(e) => setActionType(e.target.value)}>
            <option value="">All action types</option>
            {['Create', 'Edit', 'StatusChange', 'DocumentUpload', 'DocumentVersion', 'TimeEntry', 'InvoiceAction', 'Message', 'Login', 'PermissionChange', 'Payment', 'ESignature', 'Other'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        }
      />

      <Table
        columns={[
          { key: 'createdAt', label: 'Timestamp', render: (e) => new Date(e.createdAt).toLocaleString() },
          { key: 'actor', label: 'Actor', render: (e) => e.actingUser?.name || (e.actingClient ? `${e.actingClient.firstName} ${e.actingClient.lastName} (client)` : 'System') },
          { key: 'actionType', label: 'Action', render: (e) => <Badge tone="navy">{e.actionType}</Badge> },
          { key: 'recordModel', label: 'Record' },
          { key: 'description', label: 'Description' },
        ]}
        rows={entries}
      />
    </div>
  );
}
