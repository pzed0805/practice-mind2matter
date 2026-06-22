import { useEffect, useRef, useState } from 'react';
import api from '../../../services/api';
import { Card, Badge, Button } from '../../../components/ui';

export default function MatterDocumentsTab({ matterId }) {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef(null);

  function refresh() {
    api.get('/documents', { params: { matterId } }).then((res) => setDocuments(res.data));
  }
  useEffect(refresh, [matterId]);

  async function handleFileChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('matterId', matterId);
      formData.append('folderPath', '/General');
      await api.post('/documents/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      refresh();
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  async function share(docId) {
    await api.post(`/documents/${docId}/share`);
    refresh();
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <p style={{ fontSize: 12.5, color: 'var(--color-slate-500)', margin: 0 }}>
          Same file name + folder uploaded again creates a new version — nothing is overwritten.
        </p>
        <Button size="sm" onClick={() => fileInput.current?.click()} disabled={uploading}>
          {uploading ? 'Uploading…' : '+ Upload document'}
        </Button>
        <input ref={fileInput} type="file" style={{ display: 'none' }} onChange={handleFileChange} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {documents.map((doc) => (
          <Card key={doc._id} style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{doc.fileName}</div>
              <div style={{ fontSize: 12, color: 'var(--color-slate-500)' }}>
                {doc.folderPath} · v{doc.currentVersion} · updated {new Date(doc.updatedAt).toLocaleDateString()}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {doc.isSignedDocument && <Badge tone="forest">Signed</Badge>}
              {doc.sharedWithClient ? (
                <Badge tone="navy">Shared with client</Badge>
              ) : (
                <button onClick={() => share(doc._id)} style={{ fontSize: 12, color: 'var(--color-navy-700)', background: 'none', border: '1px solid var(--color-border)', borderRadius: 6, padding: '4px 10px', fontWeight: 600 }}>
                  Share with client
                </button>
              )}
            </div>
          </Card>
        ))}
        {documents.length === 0 && <div style={{ color: 'var(--color-slate-500)', fontSize: 14 }}>No documents yet.</div>}
      </div>
    </div>
  );
}
