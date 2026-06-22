import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: '◈' },
  { to: '/leads', label: 'Leads', icon: '◎' },
  { to: '/clients', label: 'Clients', icon: '◫' },
  { to: '/matters', label: 'Matters', icon: '▤' },
  { to: '/calendar', label: 'Calendar', icon: '◷' },
  { to: '/billing', label: 'Billing', icon: '$' },
  { to: '/audit-log', label: 'Audit Log', icon: '≡' },
  { to: '/settings', label: 'Settings', icon: '⚙' },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div style={styles.shell}>
      <aside style={styles.sidebar}>
        <div style={styles.brand}>
          <span style={styles.brandMark}>P365</span>
          <span style={styles.brandName}>Practice365</span>
        </div>

        <nav style={styles.nav}>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              style={({ isActive }) => ({
                ...styles.navItem,
                ...(isActive ? styles.navItemActive : {}),
              })}
            >
              <span style={styles.navIcon}>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div style={styles.userBox}>
          <div style={styles.userName}>{user?.name}</div>
          <div style={styles.userRole}>{user?.role}</div>
          <button style={styles.logoutBtn} onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </aside>

      <main style={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}

const styles = {
  shell: { display: 'flex', minHeight: '100vh' },
  sidebar: {
    width: 'var(--sidebar-width)',
    flexShrink: 0,
    background: 'var(--color-navy-900)',
    color: '#E9EDF5',
    display: 'flex',
    flexDirection: 'column',
    position: 'sticky',
    top: 0,
    height: '100vh',
  },
  brand: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 8,
    padding: '24px 24px 20px',
    borderBottom: '1px solid rgba(255,255,255,0.08)',
  },
  brandMark: {
    fontFamily: 'var(--font-mono)',
    fontWeight: 600,
    fontSize: 13,
    background: 'var(--color-forest)',
    color: '#fff',
    padding: '2px 6px',
    borderRadius: 4,
    letterSpacing: '0.02em',
  },
  brandName: { fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 600, color: '#fff' },
  nav: { display: 'flex', flexDirection: 'column', padding: '16px 12px', gap: 2, flex: 1 },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '9px 12px',
    borderRadius: 6,
    fontSize: 14,
    color: '#B8C2D9',
    fontWeight: 500,
  },
  navItemActive: {
    background: 'rgba(255,255,255,0.08)',
    color: '#fff',
  },
  navIcon: { width: 18, textAlign: 'center', fontSize: 13, opacity: 0.85 },
  userBox: {
    padding: '16px 20px 20px',
    borderTop: '1px solid rgba(255,255,255,0.08)',
  },
  userName: { fontSize: 13, fontWeight: 600, color: '#fff' },
  userRole: { fontSize: 12, color: '#8E9CBD', marginBottom: 10 },
  logoutBtn: {
    background: 'transparent',
    border: '1px solid rgba(255,255,255,0.18)',
    color: '#C9D2E5',
    borderRadius: 6,
    padding: '6px 10px',
    fontSize: 12.5,
    width: '100%',
  },
  main: { flex: 1, minWidth: 0, padding: '32px 40px', maxWidth: 1280 },
};
