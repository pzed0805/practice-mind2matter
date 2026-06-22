import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Table, Badge, PageHeader, inputStyle } from '../../components/ui';

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/clients', { params: { q } }).then((res) => setClients(res.data));
    }, 200);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle="Created automatically when a Lead's engagement letter is signed. No manual creation."
        actions={<input style={{ ...inputStyle, width: 240 }} placeholder="Search clients…" value={q} onChange={(e) => setQ(e.target.value)} />}
      />

      <Table
        columns={[
          { key: 'name', label: 'Name', render: (c) => `${c.firstName} ${c.lastName}` },
          { key: 'email', label: 'Email' },
          { key: 'phone', label: 'Phone' },
          { key: 'matters', label: 'Matters', render: (c) => <Badge tone="navy">{c.matters?.length || 0}</Badge> },
        ]}
        rows={clients}
        onRowClick={(c) => navigate(`/clients/${c._id}`)}
      />
    </div>
  );
}
