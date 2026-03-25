import { useEffect, useState } from "react";
import { deleteAutista, deletePasseggero, deleteFeedback,
         getAnalyticsOverview, getAutisti, getPasseggeri } from "../../lib/api";
import useAsyncAction from "../../hooks/useAsyncAction";
import { EmptyState, Field, Section, StatusBanner } from "../../components/UI";

export default function AdminPage() {
  const { loading, ok, error, run } = useAsyncAction();
  const [analytics, setAnalytics] = useState(null);
  const [autisti,   setAutisti]   = useState([]);
  const [passeggeri,setPasseggeri]= useState([]);
  const [tab,       setTab]       = useState("overview");
  const [delFb,     setDelFb]     = useState({ tipo:"autista", id:"" });

  const loadAll = () => Promise.all([
    run(() => getAnalyticsOverview()),
    run(() => getAutisti()),
    run(() => getPasseggeri())
  ]).then(([an, au, pa]) => {
    if (an?.data) setAnalytics(an.data);
    if (au?.data) setAutisti(au.data);
    if (pa?.data) setPasseggeri(pa.data);
  });

  useEffect(() => { loadAll(); }, []);

  return (
    <Section title="Console Admin" subtitle="Panoramica e moderazione della piattaforma">
      <StatusBanner ok={ok} error={error} />

      {/* ── Tab nav ──────────────────────────────────── */}
      <div className="tabs" style={{ marginBottom: 16 }}>
        {[["overview","📊 Panoramica"],["autisti","🚗 Autisti"],["passeggeri","🧍 Passeggeri"],["feedback","⭐ Feedback"]].map(([val, lbl]) => (
          <button key={val} className={`tab-btn ${tab === val ? "active" : ""}`} onClick={() => setTab(val)}>
            {lbl}
          </button>
        ))}
      </div>

      {/* ── Panoramica ───────────────────────────────── */}
      {tab === "overview" && analytics && (
        <div className="grid three" style={{ gap: 12 }}>
          {[
            ["🚗", "Autisti",        analytics.users.autisti,       "purple"],
            ["🧍", "Passeggeri",     analytics.users.passeggeri,    "blue"],
            ["📍", "Viaggi totali",  analytics.viaggi,              "green"],
            ["✅", "Completati",     analytics.viaggiCompletati,    "green"],
            ["🎫", "Prenotazioni",   analytics.prenotazioni,        "orange"],
            ["⭐", "Feedback",       analytics.feedback,            "orange"],
            ["⏳", "In waitlist",    analytics.waitlist,            "red"]
          ].map(([icon, label, val, color]) => (
            <div key={label} className={`stat-card ${color}`}>
              <div className="stat-icon">{icon}</div>
              <div className="stat-value">{val}</div>
              <div className="stat-label">{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Autisti ──────────────────────────────────── */}
      {tab === "autisti" && (
        <>
          {autisti.length === 0 ? <EmptyState title="Nessun autista registrato." /> : null}
          <div className="stack">
            {autisti.map(a => (
              <div key={a.id} className="booking-row">
                <div>
                  <strong>#{a.id} {a.nome} {a.cognome}</strong>
                  <span className="muted" style={{ fontSize: 12, marginLeft: 8 }}>{a.email} · {a.numeroTelefono}</span>
                  <p className="muted" style={{ fontSize: 12, margin: "2px 0 0" }}>{a.casaAutomobilistica} {a.modello} · {a.targa}</p>
                </div>
                <button className="sm inline danger" disabled={loading}
                  onClick={() => {
                    if (window.confirm(`Eliminare autista ${a.nome} ${a.cognome}?`))
                      run(() => deleteAutista(a.id), "Autista eliminato").then(loadAll);
                  }}>
                  Elimina
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ── Passeggeri ────────────────────────────────── */}
      {tab === "passeggeri" && (
        <>
          {passeggeri.length === 0 ? <EmptyState title="Nessun passeggero registrato." /> : null}
          <div className="stack">
            {passeggeri.map(p => (
              <div key={p.id} className="booking-row">
                <div>
                  <strong>#{p.id} {p.nome} {p.cognome}</strong>
                  <span className="muted" style={{ fontSize: 12, marginLeft: 8 }}>{p.email} · {p.numeroTelefono}</span>
                </div>
                <button className="sm inline danger" disabled={loading}
                  onClick={() => {
                    if (window.confirm(`Eliminare passeggero ${p.nome} ${p.cognome}?`))
                      run(() => deletePasseggero(p.id), "Passeggero eliminato").then(loadAll);
                  }}>
                  Elimina
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ── Moderazione feedback ─────────────────────── */}
      {tab === "feedback" && (
        <div className="card-sub">
          <h4 style={{ margin: "0 0 12px" }}>Elimina feedback</h4>
          <div className="grid three" style={{ gap: 10 }}>
            <Field label="Tipo">
              <select value={delFb.tipo} onChange={e => setDelFb(p => ({ ...p, tipo: e.target.value }))}>
                <option value="autista">Feedback autista</option>
                <option value="passeggero">Feedback passeggero</option>
              </select>
            </Field>
            <Field label="ID feedback">
              <input type="number" value={delFb.id} placeholder="Es. 42"
                onChange={e => setDelFb(p => ({ ...p, id: e.target.value }))} />
            </Field>
            <button className="danger" disabled={loading || !delFb.id} style={{ alignSelf: "flex-end" }}
              onClick={() => run(() => deleteFeedback(delFb.tipo, delFb.id), "Feedback eliminato")}>
              Elimina
            </button>
          </div>
        </div>
      )}
    </Section>
  );
}
