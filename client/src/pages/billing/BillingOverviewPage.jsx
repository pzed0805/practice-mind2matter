import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Table, Badge, PageHeader } from '../../components/ui';

export default function BillingOverviewPage() {
  const [invoices, setInvoices] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/invoices').then((res) => setInvoices(res.data));
  }, []);

  const toneFor = (s) => (s === 'Paid' ? 'forest' : s === 'Draft' ? 'default' : s === 'Overdue' ? 'rust' : 'amber');

  return (
    <div>
      <PageHeader title="Billing" subtitle="All invoices across the firm. Open a matter to log time, add charges, or generate a new invoice." />
      <Table
        columns={[
          { key: 'invoiceNumber', label: 'Invoice #' },
          { key: 'matter', label: 'Matter', render: (i) => i.matter?.name },
          { key: 'client', label: 'Client', render: (i) => `${i.client?.firstName} ${i.client?.lastName}` },
          { key: 'total', label: 'Total', render: (i) => `$${i.total}`, align: 'right' },
          { key: 'balanceDue', label: 'Balance due', render: (i) => `$${(i.total - i.amountPaid).toFixed(2)}`, align: 'right' },
          { key: 'status', label: 'Status', render: (i) => <Badge tone={toneFor(i.status)}>{i.status}</Badge> },
        ]}
        rows={invoices}
        onRowClick={(i) => navigate(`/matters/${i.matter?._id}`)}
      />
    </div>
  );
}
