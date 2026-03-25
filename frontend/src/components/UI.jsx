export function Section({ title, subtitle, children, actions }) {
  return (
    <div>
      <div className="page-header">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="card">
        {actions && (
          <div className="inline" style={{ marginBottom: 16, justifyContent: "flex-end" }}>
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
    <div style={{
      background: "var(--danger-light)",
      border: "1px solid #FCA5A5",
      borderRadius: "var(--radius-xs)",
      padding: "10px 14px",
      color: "var(--danger)",
      fontWeight: 500,
      fontSize: 14,
      marginBottom: 8
    }}>
      ⚠️ {error}
    </div>
  );
  if (ok) return (
    <div style={{
      background: "var(--ok-light)",
      border: "1px solid #86EFAC",
      borderRadius: "var(--radius-xs)",
      padding: "10px 14px",
      color: "#15803D",
      fontWeight: 500,
      fontSize: 14,
      marginBottom: 8
    }}>
      ✅ {ok}
    </div>
  );
  return null;
}

export function EmptyState({ title, subtitle }) {
  return (
    <div className="empty">
      <div className="empty-icon">📭</div>
      <p style={{ margin: 0, fontWeight: 600, color: "var(--text)" }}>{title}</p>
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
      <span style={{ fontSize: 11, marginLeft: 4, color: "var(--muted)" }}>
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
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "32px 20px", gap: 10 }}>
      <div style={{
        width: 20, height: 20,
        border: "2.5px solid var(--line)",
        borderTopColor: "var(--brand)",
        borderRadius: "50%",
        animation: "spin .7s linear infinite"
      }} />
      <span style={{ color: "var(--muted)", fontSize: 14 }}>Caricamento...</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
