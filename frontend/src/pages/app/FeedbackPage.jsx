import { useEffect, useState } from "react";
import {
  createFeedbackAutista, createFeedbackPasseggero,
  getFeedbackAutista, getFeedbackPasseggero,
  getEligibleTargets, getMyFeedback
} from "../../lib/api";
import { getRole } from "../../lib/auth";
import useAsyncAction from "../../hooks/useAsyncAction";
import { EmptyState, Field, Section, Spinner, Stars, StatusBanner } from "../../components/UI";

const BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

function fmtDate(dt) {
  return new Date(dt).toLocaleDateString("it-IT", { day: "2-digit", month: "short", year: "numeric" });
}

function ReceivedFeedbackCard({ f, role }) {
  const authorName = role === "Autista"
    ? `${f.passeggeroNome || ""} ${f.passeggeroCognome || ""}`.trim()
    : `${f.autistaNome || ""} ${f.autistaCognome || ""}`.trim();

  const stars = Math.round(Number(f.valutazione) || 0);

  return (
    <div className="feedback-card">
      <div className="inline" style={{ marginBottom: 8, justifyContent: "space-between" }}>
        <div className="inline">
          <div style={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            background: "var(--brand-light)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 16,
            fontWeight: 700,
            color: "var(--brand)",
            flexShrink: 0
          }}>
            {authorName.charAt(0).toUpperCase() || "?"}
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{authorName || "Anonimo"}</div>
            <div style={{ fontSize: 11, color: "var(--muted)" }}>
              {f.createdAt ? fmtDate(f.createdAt) : ""}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 2 }}>
          {"★★★★★".split("").map((_, i) => (
            <span key={i} style={{ color: i < stars ? "#F59E0B" : "#E2E8F0", fontSize: 16 }}>★</span>
          ))}
        </div>
      </div>
      {f.giudizio && (
        <p style={{ margin: 0, fontSize: 14, color: "var(--text)", lineHeight: 1.5 }}>
          "{f.giudizio}"
        </p>
      )}
    </div>
  );
}

function RatingBar({ value, label }) {
  const pct = (value / 5) * 100;
  return (
    <div className="inline" style={{ gap: 10 }}>
      <span style={{ minWidth: 60, fontSize: 13, color: "var(--muted)" }}>{label}</span>
      <div style={{ flex: 1, height: 8, background: "var(--bg-soft)", borderRadius: 4, overflow: "hidden", border: "1px solid var(--line)" }}>
        <div style={{
          height: "100%",
          width: `${pct}%`,
          background: "linear-gradient(90deg, var(--brand) 0%, var(--brand-strong) 100%)",
          borderRadius: 4,
          transition: "width .6s ease"
        }} />
      </div>
      <span style={{ minWidth: 28, fontSize: 13, fontWeight: 700, color: "var(--text)", textAlign: "right" }}>
        {parseFloat(value).toFixed(1)}
      </span>
    </div>
  );
}

export default function FeedbackPage() {
  const role = getRole();
  const { loading, ok, error, run } = useAsyncAction();
  const [activeTab, setActiveTab] = useState("da_lasciare"); // "da_lasciare" | "ricevuti" | "cerca"

  const [eligible, setEligible] = useState([]);
  const [pending,  setPending]  = useState(null);
  const [form,     setForm]     = useState({ valutazione: 5, giudizio: "" });

  const [myFeedback, setMyFeedback] = useState(null);
  const [loadingMy,  setLoadingMy]  = useState(false);

  const [view,   setView]   = useState(null);
  const [viewId, setViewId] = useState("");

  useEffect(() => {
    run(() => getEligibleTargets()).then(r => { if (r?.data) setEligible(r.data); });
  }, []);

  useEffect(() => {
    if (activeTab === "ricevuti" && !myFeedback) {
      setLoadingMy(true);
      getMyFeedback()
        .then(r => { if (r?.data) setMyFeedback(r.data); })
        .catch(() => {})
        .finally(() => setLoadingMy(false));
    }
  }, [activeTab]);

  const submit = () => run(async () => {
    if (!form.giudizio.trim()) throw new Error("Il commento è obbligatorio");
    if (role === "Passeggero") {
      return createFeedbackAutista({ id_autista: pending.id, valutazione: form.valutazione, giudizio: form.giudizio });
    }
    return createFeedbackPasseggero({ id_passeggero: pending.id, valutazione: form.valutazione, giudizio: form.giudizio });
  }, "Feedback inviato!").then(r => {
    if (r) {
      setPending(null);
      setForm({ valutazione: 5, giudizio: "" });
      setEligible(prev => prev.filter(e => !(e.id === pending.id && e.tipo === pending.tipo)));
    }
  });

  const loadFeedback = () => {
    const id = parseInt(viewId);
    if (!id) return;
    if (role === "Passeggero") run(() => getFeedbackAutista(id)).then(r => { if (r?.data) setView(r.data); });
    else run(() => getFeedbackPasseggero(id)).then(r => { if (r?.data) setView(r.data); });
  };

  return (
    <div>
      <div className="page-header">
        <h1>Feedback</h1>
        <p>Valuta chi ha viaggiato con te e consulta le tue recensioni</p>
      </div>

      <div className="card">
        {/* Tabs */}
        <div className="tabs">
          <button
            className={`tab-btn ${activeTab === "da_lasciare" ? "active" : ""}`}
            onClick={() => setActiveTab("da_lasciare")}
          >
            ✍️ Da lasciare {eligible.length > 0 && `(${eligible.length})`}
          </button>
          <button
            className={`tab-btn ${activeTab === "ricevuti" ? "active" : ""}`}
            onClick={() => setActiveTab("ricevuti")}
          >
            💌 I miei feedback
          </button>
          <button
            className={`tab-btn ${activeTab === "cerca" ? "active" : ""}`}
            onClick={() => setActiveTab("cerca")}
          >
            🔍 Cerca profilo
          </button>
        </div>

        <StatusBanner ok={ok} error={error} />

        {/* ── TAB: Da lasciare ──────────────────────────────── */}
        {activeTab === "da_lasciare" && (
          <>
            <h3 style={{ margin: "0 0 12px", color: "var(--muted)", fontWeight: 600, fontSize: 13 }}>
              {role === "Passeggero" ? "Autisti da valutare" : "Passeggeri da valutare"}
            </h3>

            {loading && eligible.length === 0 && <Spinner />}
            {!loading && eligible.length === 0 && (
              <EmptyState
                title="Nessuno da valutare"
                subtitle="Potrai lasciare feedback dopo aver completato un viaggio."
              />
            )}

            <div className="stack">
              {eligible.map(e => {
                const imgSrc = e.fotografia ? `${BASE}/uploads/${e.fotografia}` : null;
                return (
                  <div key={`${e.tipo}-${e.id}`} className="target-card">
                    <div className="inline">
                      {imgSrc
                        ? <img src={imgSrc} alt="" style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--line)" }} />
                        : (
                          <div style={{
                            width: 40, height: 40, borderRadius: "50%",
                            background: "var(--brand-light)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: 16, fontWeight: 700, color: "var(--brand)", flexShrink: 0
                          }}>
                            {e.nome?.charAt(0).toUpperCase()}
                          </div>
                        )
                      }
                      <div>
                        <strong style={{ fontSize: 14 }}>{e.nome} {e.cognome}</strong>
                        <p className="muted" style={{ fontSize: 12, margin: 0 }}>
                          {e.cittaPartenza} → {e.cittaDestinazione} · {fmtDate(e.dataOraPartenza)}
                        </p>
                      </div>
                    </div>
                    <button
                      className="sm inline"
                      onClick={() => { setPending(e); setForm({ valutazione: 5, giudizio: "" }); }}
                    >
                      ✍️ Valuta
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Form valutazione */}
            {pending && (
              <div className="card-sub" style={{ marginTop: 16 }}>
                <div className="inline" style={{ justifyContent: "space-between", marginBottom: 14 }}>
                  <h3 style={{ margin: 0 }}>Valutazione per {pending.nome} {pending.cognome}</h3>
                  <button className="sm inline ghost" onClick={() => setPending(null)}>Annulla</button>
                </div>

                {/* Star selector */}
                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 8 }}>
                    Voto
                  </div>
                  <div className="inline" style={{ gap: 6 }}>
                    {"★★★★★".split("").map((_, i) => (
                      <span
                        key={i}
                        className="stars-interactive"
                        style={{
                          cursor: "pointer",
                          color: i < form.valutazione ? "#F59E0B" : "#E2E8F0",
                          fontSize: 28,
                          transition: "color .1s, transform .1s",
                          transform: i < form.valutazione ? "scale(1.1)" : "scale(1)"
                        }}
                        onClick={() => setForm(p => ({ ...p, valutazione: i + 1 }))}
                      >★</span>
                    ))}
                    <span style={{ color: "var(--muted)", fontSize: 14, marginLeft: 6 }}>{form.valutazione}/5</span>
                  </div>
                </div>

                <Field label="Commento">
                  <textarea
                    rows={3}
                    value={form.giudizio}
                    placeholder="Descrivi la tua esperienza..."
                    onChange={e => setForm(p => ({ ...p, giudizio: e.target.value }))}
                    style={{ resize: "vertical" }}
                  />
                </Field>

                <button style={{ marginTop: 12 }} disabled={loading} onClick={submit}>
                  {loading ? "Invio in corso..." : "✉️ Invia feedback"}
                </button>
              </div>
            )}
          </>
        )}

        {/* ── TAB: Feedback ricevuti ──────────────────────── */}
        {activeTab === "ricevuti" && (
          <>
            {loadingMy && <Spinner />}

            {!loadingMy && myFeedback && (
              <>
                {/* Rating overview */}
                {myFeedback.totale > 0 && (
                  <div style={{
                    background: "linear-gradient(135deg, var(--brand-light) 0%, #F0EAFF 100%)",
                    border: "1px solid var(--brand-mid)",
                    borderRadius: "var(--radius-sm)",
                    padding: "16px 20px",
                    marginBottom: 16,
                    display: "flex",
                    alignItems: "center",
                    gap: 24
                  }}>
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontSize: 44, fontWeight: 800, color: "var(--brand)", lineHeight: 1 }}>
                        {myFeedback.media}
                      </div>
                      <div style={{ marginTop: 4 }}>
                        <Stars value={myFeedback.media} />
                      </div>
                      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                        {myFeedback.totale} recensioni
                      </div>
                    </div>
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                      {[5,4,3,2,1].map(star => {
                        const count = myFeedback.feedback.filter(f => Math.round(f.valutazione) === star).length;
                        const pct = myFeedback.totale > 0 ? (count / myFeedback.totale) * 100 : 0;
                        return (
                          <div key={star} className="inline" style={{ gap: 8 }}>
                            <span style={{ fontSize: 12, color: "var(--muted)", minWidth: 16 }}>{star}★</span>
                            <div style={{ flex: 1, height: 8, background: "rgba(107,70,255,.1)", borderRadius: 4, overflow: "hidden" }}>
                              <div style={{
                                height: "100%",
                                width: `${pct}%`,
                                background: "var(--brand)",
                                borderRadius: 4,
                                transition: "width .6s ease"
                              }} />
                            </div>
                            <span style={{ fontSize: 12, color: "var(--muted)", minWidth: 16, textAlign: "right" }}>{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {myFeedback.totale === 0 && (
                  <EmptyState
                    title="Ancora nessun feedback ricevuto"
                    subtitle={role === "Autista"
                      ? "I passeggeri potranno valutarti dopo aver completato un viaggio con te."
                      : "Gli autisti potranno valutarti dopo un viaggio completato insieme."}
                  />
                )}

                <div className="stack">
                  {myFeedback.feedback.map(f => (
                    <ReceivedFeedbackCard key={f.id} f={f} role={role} />
                  ))}
                </div>
              </>
            )}

            {!loadingMy && !myFeedback && (
              <EmptyState title="Impossibile caricare i feedback" subtitle="Riprova più tardi." />
            )}
          </>
        )}

        {/* ── TAB: Cerca profilo ────────────────────────────── */}
        {activeTab === "cerca" && (
          <>
            <p className="muted" style={{ marginBottom: 14 }}>
              {role === "Passeggero"
                ? "Inserisci l'ID di un autista per vedere le sue recensioni."
                : "Inserisci l'ID di un passeggero per vedere le sue recensioni."}
            </p>
            <div className="inline" style={{ gap: 10, marginBottom: 14 }}>
              <input
                value={viewId}
                placeholder="Inserisci ID..."
                style={{ maxWidth: 180 }}
                type="number"
                onChange={e => setViewId(e.target.value)}
                onKeyDown={e => e.key === "Enter" && loadFeedback()}
              />
              <button className="sm inline" onClick={loadFeedback} disabled={loading || !viewId}>
                {loading ? "..." : "🔍 Cerca"}
              </button>
              {view && (
                <button className="sm inline ghost" onClick={() => { setView(null); setViewId(""); }}>
                  Chiudi
                </button>
              )}
            </div>

            {view && (
              <div>
                <div className="inline" style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: "var(--brand)" }}>{view.media}</div>
                  <div>
                    <Stars value={view.media} />
                    <p className="muted" style={{ fontSize: 12, margin: "2px 0 0" }}>{view.totale} recensioni</p>
                  </div>
                </div>
                <div className="stack">
                  {view.feedback.length === 0 && <EmptyState title="Ancora nessun feedback per questo profilo." />}
                  {view.feedback.map(f => (
                    <ReceivedFeedbackCard key={f.id} f={f} role={role} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
