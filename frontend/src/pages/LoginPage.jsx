import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../lib/api";
import { saveSession } from "../lib/auth";
import { Field, StatusBanner } from "../components/UI";

export default function LoginPage() {
  const navigate = useNavigate();
  const [form,    setForm]    = useState({ email: "", password: "", role: "Passeggero" });
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await login(form);
      if (!data?.status || !data?.token) throw new Error(data?.message || "Login fallito");
      saveSession(data.token, form.role);
      navigate("/app/dashboard");
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Errore di login");
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-wrap">
      {/* Left panel */}
      <div className="auth-left">
        <div className="auth-left-logo">🚗</div>
        <h1>BlaBlaCar Urban</h1>
        <p>La piattaforma di car pooling urbano per la tua città. Viaggia insieme, risparmia di più.</p>
        <div className="auth-features">
          <div className="auth-feature">
            <div className="auth-feature-icon">🔒</div>
            <span>Accesso sicuro con JWT e autenticazione a ruoli</span>
          </div>
          <div className="auth-feature">
            <div className="auth-feature-icon">⭐</div>
            <span>Sistema di recensioni e valutazioni reciproche</span>
          </div>
          <div className="auth-feature">
            <div className="auth-feature-icon">📊</div>
            <span>Dashboard con statistiche e grafici personali</span>
          </div>
          <div className="auth-feature">
            <div className="auth-feature-icon">🔔</div>
            <span>Notifiche in tempo reale per prenotazioni</span>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="auth-right">
        <div className="auth-form-wrap">
          <h2>Bentornato 👋</h2>
          <p className="auth-subtitle">Accedi al tuo account per continuare</p>

          {/* Role selector */}
          <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
            {["Passeggero", "Autista", "Admin"].map(r => (
              <button
                key={r}
                type="button"
                className={`tab-btn ${form.role === r ? "active" : ""}`}
                onClick={() => setForm(p => ({ ...p, role: r }))}
                style={{ flex: 1 }}
              >
                {r === "Passeggero" ? "🧍" : r === "Autista" ? "🚗" : "⚙️"} {r}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Field label="Email">
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={onChange}
                required
                autoComplete="email"
                placeholder="es. mario@email.com"
              />
            </Field>
            <Field label="Password">
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={onChange}
                required
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </Field>

            <StatusBanner error={error} />

            <button type="submit" disabled={loading} style={{ marginTop: 4 }}>
              {loading ? "Accesso in corso..." : `Accedi come ${form.role} →`}
            </button>
          </form>

          <p style={{ marginTop: 20, textAlign: "center", color: "var(--muted)", fontSize: 14 }}>
            Non hai un account?{" "}
            <Link to="/register" style={{ color: "var(--brand)", fontWeight: 600, textDecoration: "none" }}>
              Registrati gratis
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
