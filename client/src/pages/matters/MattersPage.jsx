import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Table, Badge, PageHeader } from '../../components/ui';

const RETAINER_TONE = { 'Not Collected': 'rust', 'Partially Collected': 'amber', Collected: 'forest' };

export default function MattersPage() {
  const [matters, setMatters] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/matters').then((res) => setMatters(res.data));
  }, []);

  return (
    <div>
      <PageHeader title="Matters" subtitle="Every matter originates from a Lead-to-Client conversion." />

      <Table
        columns={[
          { key: 'name', label: 'Matter' },
          { key: 'client', label: 'Client', render: (m) => m.clients?.map((c) => `${c.firstName} ${c.lastName}`).join(', ') },
          { key: 'attorney', label: 'Attorney', render: (m) => m.responsibleAttorney?.name },
          { key: 'status', label: 'Status', render: (m) => <Badge tone="navy">{m.status}</Badge> },
          {
            key: 'retainer',
            label: 'Retainer',
            render: (m) => <Badge tone={RETAINER_TONE[m.summary?.retainerCollectionStatus] || 'default'}>{m.summary?.retainerCollectionStatus || 'Not Collected'}</Badge>,
          },
        ]}
        rows={matters}
        onRowClick={(m) => navigate(`/matters/${m._id}`)}
      />
    </div>
  );
}
