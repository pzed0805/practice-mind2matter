import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PortalAuthProvider, usePortalAuth } from './context/PortalAuthContext';

import AppLayout from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import RegisterFirmPage from './pages/RegisterFirmPage';
import DashboardPage from './pages/DashboardPage';
import LeadsPage from './pages/leads/LeadsPage';
import LeadDetailPage from './pages/leads/LeadDetailPage';
import ClientsPage from './pages/clients/ClientsPage';
import ClientDetailPage from './pages/clients/ClientDetailPage';
import MattersPage from './pages/matters/MattersPage';
import MatterDetailPage from './pages/matters/MatterDetailPage';
import CalendarPage from './pages/calendar/CalendarPage';
import BillingOverviewPage from './pages/billing/BillingOverviewPage';
import AuditLogPage from './pages/AuditLogPage';
import SettingsPage from './pages/settings/SettingsPage';
import SigningPage from './pages/SigningPage';

import PortalLoginPage from './pages/portal/PortalLoginPage';
import PortalHomePage from './pages/portal/PortalHomePage';
import PortalMatterPage from './pages/portal/PortalMatterPage';

import './styles/global.css';

function RequireStaffAuth({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RequirePortalAuth({ children }) {
  const { client } = usePortalAuth();
  if (!client) return <Navigate to="/portal/login" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PortalAuthProvider>
          <Routes>
            {/* Staff auth */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterFirmPage />} />

            {/* Public e-signature signing link (Section 8) */}
            <Route path="/sign/:token" element={<SigningPage />} />

            {/* Client portal (Section 7) */}
            <Route path="/portal/login" element={<PortalLoginPage />} />
            <Route path="/portal" element={<RequirePortalAuth><PortalHomePage /></RequirePortalAuth>} />
            <Route path="/portal/matters/:matterId" element={<RequirePortalAuth><PortalMatterPage /></RequirePortalAuth>} />

            {/* Staff app */}
            <Route
              path="/"
              element={
                <RequireStaffAuth>
                  <AppLayout />
                </RequireStaffAuth>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="leads" element={<LeadsPage />} />
              <Route path="leads/:id" element={<LeadDetailPage />} />
              <Route path="clients" element={<ClientsPage />} />
              <Route path="clients/:id" element={<ClientDetailPage />} />
              <Route path="matters" element={<MattersPage />} />
              <Route path="matters/:id" element={<MatterDetailPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="billing" element={<BillingOverviewPage />} />
              <Route path="audit-log" element={<AuditLogPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </PortalAuthProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
