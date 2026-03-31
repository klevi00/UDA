export function Section({ title, subtitle, children, actions }) {
  return (
    <div>
      <div className="page-header">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="card">
        {actions && (
          <div className="inline" style={{ marginBottom: 20, justifyContent: "flex-end" }}>
            {actions}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function StatusBanner({ ok, error }) {
  if (error) return (
    <div className="status-banner-error">
      <span style={{ fontSize: 17 }}>⚠️</span>
      {error}
    </div>
  );
  if (ok) return (
    <div className="status-banner-ok">
      <span style={{ fontSize: 17 }}>✅</span>
      {ok}
    </div>
  );
  return null;
}

export function EmptyState({ title, subtitle }) {
  return (
    <div className="empty">
      <div className="empty-icon">📭</div>
      <p style={{ margin: 0, fontWeight: 700, color: "var(--text-strong)", fontSize: 15 }}>{title}</p>
      {subtitle && <p className="muted" style={{ marginTop: 6, fontSize: 13 }}>{subtitle}</p>}
    </div>
  );
}

export function Badge({ label, type }) {
  return <span className={`badge ${type || ""}`}>{label}</span>;
}

export function Stars({ value }) {
  const v = Math.round(Number(value) || 0);
  return (
    <span className="stars" title={`${value}/5`}>
      {"★".repeat(v)}{"☆".repeat(5 - v)}
      <span style={{ fontSize: 11, marginLeft: 5, color: "var(--muted)", fontWeight: 500 }}>
        {Number(value).toFixed(1)}
      </span>
    </span>
  );
}

export function Chip({ label, type }) {
  return <span className={`chip ${type || ""}`}>{label}</span>;
}

export function Spinner() {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "52px 20px",
      gap: 16
    }}>
      <div style={{
        width: 40, height: 40,
        border: "3px solid var(--line-strong)",
        borderTopColor: "var(--brand)",
        borderRadius: "50%",
        animation: "spin .8s linear infinite",
        boxShadow: "0 0 16px rgba(34,211,238,.2)"
      }} />
      <span style={{ color: "var(--muted)", fontSize: 13, fontWeight: 500 }}>Caricamento...</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
