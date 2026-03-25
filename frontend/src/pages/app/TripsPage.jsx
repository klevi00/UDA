import { useEffect, useState } from "react";
import { createPrenotazione, joinWaitlist, searchViaggi } from "../../lib/api";
import { getRole } from "../../lib/auth";
import useAsyncAction from "../../hooks/useAsyncAction";
import { Badge, EmptyState, Field, Section, Spinner, Stars, StatusBanner } from "../../components/UI";

const BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

function fmtDate(dt) {
  return new Date(dt).toLocaleString("it-IT", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}
function fmtDuration(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}h${m > 0 ? ` ${m}min` : ""}` : `${m}min`;
}

export default function TripsPage() {
  const role   = getRole();
  const canAct = role === "Passeggero" || role === "Admin";
  const { loading, ok, error, run } = useAsyncAction();
  const [filters, setFilters] = useState({ citta_partenza:"", citta_destinazione:"", data:"" });
  const [trips,   setTrips]   = useState([]);
  const [searched, setSearched] = useState(false);

  const load = (q = {}) => run(() => searchViaggi(q)).then(d => {
    if (d?.data) { setTrips(d.data); setSearched(true); }
  });

  useEffect(() => { load(); }, []);

  const book      = (id) => run(() => createPrenotazione(id), "Prenotazione inviata! Attendi conferma dall'autista.");
  const waitlist  = (id) => run(() => joinWaitlist(id),       "Aggiunto alla lista d'attesa.");

  return (
    <Section title="Cerca viaggi" subtitle="Trova un passaggio disponibile">
      <StatusBanner ok={ok} error={error} />

      {/* Filtri ──────────────────────────────────────── */}
      <div className="grid four" style={{ marginBottom: 14 }}>
        <Field label="Partenza">
          <input value={filters.citta_partenza} placeholder="Es. Roma"
            onChange={e => setFilters(p => ({ ...p, citta_partenza: e.target.value }))} />
        </Field>
        <Field label="Destinazione">
          <input value={filters.citta_destinazione} placeholder="Es. Milano"
            onChange={e => setFilters(p => ({ ...p, citta_destinazione: e.target.value }))} />
        </Field>
        <Field label="Data">
          <input type="date" value={filters.data} onChange={e => setFilters(p => ({ ...p, data: e.target.value }))} />
        </Field>
        <button onClick={() => load(filters)} disabled={loading} style={{ alignSelf: "flex-end" }}>
          {loading ? "Ricerca..." : "Cerca"}
        </button>
      </div>

      {/* Risultati ───────────────────────────────────── */}
      {loading && !searched && <Spinner />}
      {searched && trips.length === 0 && (
        <EmptyState title="Nessun viaggio trovato" subtitle="Prova a modificare i filtri di ricerca." />
      )}

      <div className="stack">
        {trips.map(t => {
          const posti = t.postiDisponibili ?? (t.maxPasseggeri - (t.passeggeriAccettati || 0));
          const pieno = t.pieno || posti <= 0;
          const imgSrc = t.fotografia ? `${BASE}/uploads/${t.fotografia}` : null;

          return (
            <article key={t.id} className="trip-card">
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ marginBottom: 6 }}>
                  {t.cittaPartenza} → {t.cittaDestinazione}
                </h3>
                <div className="trip-card-meta">
                  <span className="chip">{fmtDate(t.dataOraPartenza)}</span>
                  <span className="chip">€{Number(t.costo).toFixed(2)}</span>
                  <span className="chip">{fmtDuration(t.tempo)}</span>
                  <span className={`chip ${pieno ? "full" : "free"}`}>
                    {pieno ? "Pieno" : `${posti} ${posti !== 1 ? "posti liberi" : "posto libero"}`}
                  </span>
                </div>
                <div className="inline" style={{ marginTop: 8, gap: 10 }}>
                  {imgSrc && <img src={imgSrc} alt="" style={{ width: 28, height: 28, borderRadius: "50%", objectFit: "cover" }} />}
                  <span className="muted" style={{ fontSize: 13 }}>{t.autistaNome} {t.autistaCognome}</span>
                  {t.mediaValutazione && Number(t.mediaValutazione) > 0 && (
                    <Stars value={t.mediaValutazione} />
                  )}
                </div>
              </div>

              {canAct && (
                <div className="inline" style={{ flexShrink: 0 }}>
                  {!pieno
                    ? <button className="sm inline" onClick={() => book(t.id)} disabled={loading}>Prenota</button>
                    : <button className="sm inline ghost" onClick={() => waitlist(t.id)} disabled={loading}>Lista attesa</button>
                  }
                </div>
              )}
            </article>
          );
        })}
      </div>
    </Section>
  );
}
