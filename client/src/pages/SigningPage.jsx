import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, Button, Field, inputStyle } from '../components/ui';

const publicApi = axios.create({ baseURL: '/api' });

export default function SigningPage() {
  const { token } = useParams();
  const [request, setRequest] = useState(null);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(null);
  const [signing, setSigning] = useState(false);
  const [conversionForm, setConversionForm] = useState({ matterName: '', practiceArea: '', retainerAmountAgreed: 0, billingType: 'Hourly' });

  useEffect(() => {
    publicApi
      .get(`/esignature/sign/${token}`)
      .then((res) => {
        setRequest(res.data);
        if (res.data.purpose === 'EngagementLetter') {
          setConversionForm((f) => ({ ...f, matterName: res.data.documentLabel }));
        }
      })
      .catch((err) => setError(err.response?.data?.message || 'This signing link is invalid or has expired.'));
  }, [token]);

  async function handleSign(e) {
    e.preventDefault();
    setSigning(true);
    try {
      await publicApi.post(`/esignature/sign/${token}/event`, { type: 'FieldCompleted', detail: 'Signature field' });
      const { data } = await publicApi.post(`/esignature/sign/${token}/complete`, conversionForm);
      setCompleted(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not complete signing.');
    } finally {
      setSigning(false);
    }
  }

  if (error) {
    return (
      <Centered>
        <Card style={{ padding: 32, maxWidth: 420, textAlign: 'center' }}>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Unable to load document</h2>
          <p style={{ color: 'var(--color-slate-500)', fontSize: 14 }}>{error}</p>
        </Card>
      </Centered>
    );
  }

  if (completed) {
    return (
      <Centered>
        <Card style={{ padding: 32, maxWidth: 460, textAlign: 'center' }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>✓</div>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Document signed</h2>
          <p style={{ color: 'var(--color-slate-500)', fontSize: 14, marginBottom: 14 }}>
            A certificate of completion has been generated and attached to the document.
          </p>
          {completed.convertedToClient && (
            <p style={{ fontSize: 13.5, color: 'var(--color-forest)', fontWeight: 600 }}>
              Your engagement is now active. The firm will be in touch with portal access shortly.
            </p>
          )}
        </Card>
      </Centered>
    );
  }

  if (!request) return <Centered><div style={{ color: 'var(--color-slate-500)' }}>Loading document…</div></Centered>;

  return (
    <Centered>
      <Card style={{ padding: 32, maxWidth: 480, width: '100%' }}>
        <h2 style={{ fontSize: 19, marginBottom: 4 }}>{request.documentLabel}</h2>
        <p style={{ color: 'var(--color-slate-500)', fontSize: 13.5, marginBottom: 22 }}>
          For signature by {request.signerName} ({request.signerEmail})
        </p>

        <div style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 8, padding: 18, marginBottom: 20, fontSize: 13.5, color: 'var(--color-slate-700)', lineHeight: 1.6 }}>
          This is a placeholder rendering of the document content. In production, the full document
          would be displayed here for review prior to signature.
        </div>

        <form onSubmit={handleSign} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {request.purpose === 'EngagementLetter' && (
            <>
              <Field label="Matter name">
                <input style={inputStyle} value={conversionForm.matterName} onChange={(e) => setConversionForm((f) => ({ ...f, matterName: e.target.value }))} />
              </Field>
              <Field label="Practice area">
                <input style={inputStyle} value={conversionForm.practiceArea} onChange={(e) => setConversionForm((f) => ({ ...f, practiceArea: e.target.value }))} />
              </Field>
            </>
          )}
          <Button type="submit" disabled={signing}>{signing ? 'Applying signature…' : 'Sign document'}</Button>
        </form>
      </Card>
    </Centered>
  );
}

function Centered({ children }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-bg)', padding: 20 }}>
      {children}
    </div>
  );
}
