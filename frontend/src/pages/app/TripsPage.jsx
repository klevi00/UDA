import { useEffect, useState } from "react";
import { createPrenotazione, getMyPrenotazioni, joinWaitlist, searchViaggi } from "../../lib/api";
import { getRole } from "../../lib/auth";
import useAsyncAction from "../../hooks/useAsyncAction";
import { Badge, EmptyState, Field, Section, Spinner, StatusBanner, Stars } from "../../components/UI";
import TripMap from "../../components/TripMap";

const BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

function fmtDate(dt) {
  return new Date(dt).toLocaleString("it-IT", { weekday:"short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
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

  const [filters,   setFilters]   = useState({ citta_partenza: "", citta_destinazione: "", data: "" });
  const [trips,     setTrips]     = useState([]);
  const [searched,  setSearched]  = useState(false);
  const [openMaps,  setOpenMaps]  = useState(new Set());
  const [bookedIds, setBookedIds] = useState(new Set());

  const load = (q = {}) =>
    run(() => searchViaggi(q)).then(d => {
      if (d?.data) { setTrips(d.data); setSearched(true); }
    });

  useEffect(() => {
    load();
    if (canAct) {
      getMyPrenotazioni().then(r => {
        if (r?.data) {
          const ids = new Set(r.data.filter(b => b.stato !== "rifiutata").map(b => b.idViaggio));
          setBookedIds(ids);
        }
      }).catch(() => {});
    }
  }, []);

  const book = (id) =>
    run(() => createPrenotazione(id), r => r.message)
      .then(r => { if (r) setBookedIds(prev => new Set(prev).add(id)); });
  const waitlist = (id) => run(() => joinWaitlist(id),       "Aggiunto alla lista d'attesa.");

  const toggleMap = (id) =>
    setOpenMaps(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  return (
    <Section title="Cerca viaggi" subtitle="Trova un passaggio disponibile nella tua città">
      <StatusBanner ok={ok} error={error} />

      {/* ── Filtri ──────────────────────────────────────────────────────────── */}
      <div className="search-bar">
        <div className="search-fields">
          <Field label="Partenza">
            <input
              value={filters.citta_partenza}
              placeholder="Es. Roma"
              onChange={e => setFilters(p => ({ ...p, citta_partenza: e.target.value }))}
            />
          </Field>
          <Field label="Destinazione">
            <input
              value={filters.citta_destinazione}
              placeholder="Es. Milano"
              onChange={e => setFilters(p => ({ ...p, citta_destinazione: e.target.value }))}
            />
          </Field>
          <Field label="Data">
            <input
              type="date"
              value={filters.data}
              onChange={e => setFilters(p => ({ ...p, data: e.target.value }))}
            />
          </Field>
        </div>
        <button
          className="search-btn"
          onClick={() => load(filters)}
          disabled={loading}
        >
          {loading ? "Ricerca…" : "🔍 Cerca"}
        </button>
      </div>

      {/* ── Risultati ───────────────────────────────────────────────────────── */}
      {loading && !searched && <Spinner />}

      {searched && trips.length === 0 && (
        <EmptyState
          title="Nessun viaggio trovato"
          subtitle="Prova a modificare i filtri o a cercare con date diverse."
        />
      )}

      {trips.length > 0 && (
        <p style={{ color: "var(--muted)", fontSize: 13, margin: "0 0 14px" }}>
          {trips.length} viaggio{trips.length !== 1 ? "i" : ""} trovato{trips.length !== 1 ? "i" : ""}
        </p>
      )}

      <div className="stack">
        {trips.map(t => {
          const posti  = t.postiDisponibili ?? (t.maxPasseggeri - (t.passeggeriAccettati || 0));
          const pieno  = t.pieno || posti <= 0;
          const imgSrc = t.fotografia ? `${BASE}/uploads/${t.fotografia}` : null;
          const mapOpen = openMaps.has(t.id);

          return (
            <article key={t.id} className="trip-card-v2">
              {/* ── Card header row ── */}
              <div className="trip-card-row">
                {/* Route */}
                <div className="trip-route">
                  <span className="trip-city from">{t.cittaPartenza}</span>
                  <span className="trip-arrow">→</span>
                  <span className="trip-city to">{t.cittaDestinazione}</span>
                </div>

                {/* Meta chips */}
                <div className="trip-meta-row">
                  <span className="chip">🕐 {fmtDate(t.dataOraPartenza)}</span>
                  <span className="chip brand">€{Number(t.costo).toFixed(2)}</span>
                  <span className="chip">⏱ {fmtDuration(t.tempo)}</span>
                  <span className={`chip ${pieno ? "full" : "free"}`}>
                    {pieno ? "🔴 Pieno" : `🟢 ${posti} ${posti !== 1 ? "posti" : "posto"}`}
                  </span>
                </div>

                {/* Driver + actions */}
                <div className="trip-footer-row">
                  <div className="trip-driver">
                    {imgSrc
                      ? <img src={imgSrc} alt="" className="driver-avatar" />
                      : <div className="driver-avatar-placeholder">{t.autistaNome?.[0]}</div>
                    }
                    <div>
                      <span className="driver-name">{t.autistaNome} {t.autistaCognome}</span>
                      {t.mediaValutazione && Number(t.mediaValutazione) > 0 && (
                        <Stars value={t.mediaValutazione} />
                      )}
                    </div>
                  </div>

                  <div className="trip-actions">
                    <button
                      className={`sm inline ghost map-toggle-btn${mapOpen ? " active" : ""}`}
                      onClick={() => toggleMap(t.id)}
                      title={mapOpen ? "Chiudi mappa" : "Vedi su mappa"}
                    >
                      🗺️ {mapOpen ? "Chiudi" : "Mappa"}
                    </button>

                    {canAct && (
                      bookedIds.has(t.id)
                        ? <button className="sm inline" disabled style={{ opacity: 0.6, cursor: "default" }}>
                            ✓ Prenotato
                          </button>
                        : !pieno
                          ? <button className="sm inline" onClick={() => book(t.id)} disabled={loading}>
                              Prenota
                            </button>
                          : <button className="sm inline ghost" onClick={() => waitlist(t.id)} disabled={loading}>
                              Lista attesa
                            </button>
                    )}
                  </div>
                </div>
              </div>

              {/* ── Map (expandable) ── */}
              {mapOpen && (
                <div className="trip-map-container">
                  <TripMap from={t.cittaPartenza} to={t.cittaDestinazione} height={260} />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </Section>
  );
}
