export function Card({ children, style, ...props }) {
  return (
    <div
      style={{
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        boxShadow: 'var(--shadow-card)',
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}

const BADGE_COLORS = {
  default: { bg: '#EEF0F4', fg: 'var(--color-slate-700)' },
  navy: { bg: '#E5E9F2', fg: 'var(--color-navy-700)' },
  forest: { bg: 'var(--color-forest-soft)', fg: 'var(--color-forest)' },
  amber: { bg: 'var(--color-amber-soft)', fg: 'var(--color-amber)' },
  rust: { bg: 'var(--color-rust-soft)', fg: 'var(--color-rust)' },
};

export function Badge({ children, tone = 'default' }) {
  const c = BADGE_COLORS[tone] || BADGE_COLORS.default;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '3px 9px',
        borderRadius: 100,
        fontSize: 12,
        fontWeight: 600,
        background: c.bg,
        color: c.fg,
        letterSpacing: '0.01em',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );
}

export function Button({ children, variant = 'primary', size = 'md', style, ...props }) {
  const base = {
    border: 'none',
    borderRadius: 6,
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    transition: 'background 0.12s ease',
  };
  const sizes = {
    sm: { padding: '6px 12px', fontSize: 13 },
    md: { padding: '9px 16px', fontSize: 14 },
  };
  const variants = {
    primary: { background: 'var(--color-navy-700)', color: '#fff' },
    secondary: { background: '#fff', color: 'var(--color-navy-700)', border: '1px solid var(--color-border)' },
    danger: { background: 'var(--color-rust)', color: '#fff' },
    ghost: { background: 'transparent', color: 'var(--color-slate-700)' },
  };
  return (
    <button style={{ ...base, ...sizes[size], ...variants[variant], ...style }} {...props}>
      {children}
    </button>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 28 }}>
      <div>
        <h1 style={{ fontSize: 26 }}>{title}</h1>
        {subtitle && <p style={{ color: 'var(--color-slate-500)', margin: '6px 0 0', fontSize: 14.5 }}>{subtitle}</p>}
      </div>
      {actions && <div style={{ display: 'flex', gap: 10 }}>{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, body, action }) {
  return (
    <Card style={{ padding: '48px 32px', textAlign: 'center' }}>
      <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-navy-900)', marginBottom: 6 }}>{title}</div>
      <div style={{ fontSize: 14, color: 'var(--color-slate-500)', marginBottom: action ? 18 : 0 }}>{body}</div>
      {action}
    </Card>
  );
}

export function Table({ columns, rows, onRowClick, keyField = '_id' }) {
  return (
    <Card style={{ overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#FAFAF8', borderBottom: '1px solid var(--color-border)' }}>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{
                  textAlign: col.align || 'left',
                  padding: '11px 18px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  color: 'var(--color-slate-500)',
                }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row[keyField]}
              onClick={() => onRowClick?.(row)}
              style={{
                borderBottom: '1px solid var(--color-border)',
                cursor: onRowClick ? 'pointer' : 'default',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#FAFAF8')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              {columns.map((col) => (
                <td key={col.key} style={{ padding: '13px 18px', fontSize: 14, textAlign: col.align || 'left' }}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <div style={{ padding: '32px', textAlign: 'center', color: 'var(--color-slate-500)', fontSize: 14 }}>
          No records yet.
        </div>
      )}
    </Card>
  );
}

export function Field({ label, children }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--color-slate-700)' }}>
      {label}
      {children}
    </label>
  );
}

export const inputStyle = {
  padding: '9px 11px',
  borderRadius: 6,
  border: '1px solid var(--color-border)',
  fontSize: 14,
  background: '#fff',
  fontWeight: 400,
  color: 'var(--color-ink)',
};
