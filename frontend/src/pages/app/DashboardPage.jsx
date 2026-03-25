import { useEffect, useState } from "react";
import { getMyStats } from "../../lib/api";
import { getRole } from "../../lib/auth";
import { Spinner, Stars } from "../../components/UI";

function fmtEuro(v) {
  return `€${parseFloat(v || 0).toFixed(2)}`;
}

const CHART_H = 120; // px available for bars

function BarChart({ data, valueKey, labelKey, color = "brand", title }) {
  if (!data || data.length === 0) return (
    <div className="chart-wrap">
      <p className="chart-title">{title}</p>
      <p style={{ color: "var(--muted)", textAlign: "center", padding: "20px 0", margin: 0, fontSize: 13 }}>
        Nessun dato disponibile
      </p>
    </div>
  );

  const max = Math.max(...data.map(d => Number(d[valueKey]) || 0), 1);
  const isGreen = color === "green";
  const barColor = isGreen
    ? "linear-gradient(180deg,#22C55E 0%,#16A34A 100%)"
    : "linear-gradient(180deg,var(--brand) 0%,var(--brand-strong) 100%)";

  return (
    <div className="chart-wrap">
      <p className="chart-title">{title}</p>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: CHART_H + 28, paddingBottom: 28, position: "relative", borderBottom: "1px solid var(--line)" }}>
        {data.map((d, i) => {
          const val   = Number(d[valueKey]) || 0;
          const barH  = val > 0 ? Math.max((val / max) * CHART_H, 6) : 0;
          return (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%", position: "relative" }}>
              <div
                title={`${d[labelKey]}: ${val}`}
                style={{
                  width: "80%",
                  height: barH,
                  background: barColor,
                  borderRadius: "5px 5px 0 0",
                  transition: "height .5s ease",
                  cursor: "default"
                }}
              />
              <span style={{
                position: "absolute",
                bottom: -24,
                fontSize: 10,
                color: "var(--muted)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: "100%",
                textAlign: "center",
                width: "100%",
                padding: "0 2px"
              }}>
                {d[labelKey]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CityMap({ cities }) {
  if (!cities || cities.length === 0) return (
    <div className="chart-wrap">
      <p className="chart-title">🗺️ Città visitate</p>
      <p style={{ color: "var(--muted)", textAlign: "center", padding: "20px 0", margin: 0, fontSize: 13 }}>
        Nessuna città visitata ancora
      </p>
    </div>
  );

  const max = Math.max(...cities.map(c => c.volte));

  const getSize = (volte) => {
    const ratio = volte / max;
    if (ratio >= 0.75) return "size-1";
    if (ratio >= 0.5)  return "size-2";
    if (ratio >= 0.25) return "size-3";
    return "size-4";
  };

  return (
    <div className="chart-wrap">
      <p className="chart-title">🗺️ Città visitate</p>
      <p style={{ color: "var(--muted)", fontSize: 12, margin: "0 0 14px" }}>
        Dimensione proporzionale al numero di passaggi
      </p>
      <div className="city-grid">
        {cities.map((c, i) => (
          <div key={i} className={`city-pill ${getSize(c.volte)}`} title={`${c.citta}: ${c.volte} ${c.volte === 1 ? "viaggio" : "viaggi"}`}>
            📍 {c.citta}
            <span className="city-count">{c.volte}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatCard({ icon, value, label, color }) {
  return (
    <div className={`stat-card ${color}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export default function DashboardPage() {
  const role = getRole();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getMyStats()
      .then(r => { if (r?.data) setStats(r.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const isAutista = role === "Autista";

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Panoramica della tua attività su BlaBlaCar Urban</p>
      </div>

      {loading && <Spinner />}

      {!loading && stats && (
        <>
          {/* Stat cards */}
          <div className="grid four" style={{ marginBottom: 20 }}>
            <StatCard
              icon="🚗"
              value={stats.totalViaggi}
              label={isAutista ? "Viaggi creati" : "Viaggi effettuati"}
              color="purple"
            />
            <StatCard
              icon={isAutista ? "💰" : "💸"}
              value={fmtEuro(stats.totaleSoldi)}
              label={isAutista ? "Guadagno totale" : "Spesa totale"}
              color="green"
            />
            <StatCard
              icon="⭐"
              value={`${stats.avgRating}/5`}
              label="Valutazione media ricevuta"
              color="orange"
            />
            <StatCard
              icon="📍"
              value={stats.citta?.length ?? 0}
              label="Città visitate"
              color="blue"
            />
          </div>

          {/* Charts row */}
          <div className="grid two" style={{ marginBottom: 20 }}>
            <BarChart
              data={stats.viaggiPerMese}
              valueKey="viaggi"
              labelKey="mese"
              color="brand"
              title={`📈 ${isAutista ? "Viaggi creati" : "Viaggi effettuati"} per mese`}
            />
            <BarChart
              data={stats.viaggiPerMese}
              valueKey="soldi"
              labelKey="mese"
              color="green"
              title={`💰 ${isAutista ? "Guadagno" : "Spesa"} per mese (€)`}
            />
          </div>

          {/* City map */}
          <CityMap cities={stats.citta} />

          {/* Rating display */}
          {parseFloat(stats.avgRating) > 0 && (
            <div className="chart-wrap" style={{ marginTop: 20 }}>
              <p className="chart-title">⭐ La tua reputazione</p>
              <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 0" }}>
                <div style={{
                  fontSize: 48,
                  fontWeight: 800,
                  color: "var(--brand)",
                  lineHeight: 1,
                  letterSpacing: "-2px"
                }}>
                  {stats.avgRating}
                </div>
                <div>
                  <Stars value={stats.avgRating} />
                  <p style={{ margin: "4px 0 0", color: "var(--muted)", fontSize: 13 }}>
                    Valutazione media basata sui feedback ricevuti
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {!loading && !stats && (
        <div className="empty" style={{ marginTop: 20 }}>
          <div className="empty-icon">📊</div>
          <p style={{ margin: 0, fontWeight: 600 }}>Nessun dato disponibile</p>
          <p className="muted" style={{ marginTop: 4 }}>
            Inizia a {isAutista ? "creare viaggi" : "prenotare viaggi"} per vedere le tue statistiche.
          </p>
        </div>
      )}
    </div>
  );
}
