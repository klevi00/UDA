import { useEffect, useState } from "react";
import { deletePrenotazione, getMyPrenotazioni } from "../../lib/api";
import useAsyncAction from "../../hooks/useAsyncAction";
import { Badge, EmptyState, Section, Spinner, StatusBanner } from "../../components/UI";

function fmtDate(dt) {
  return new Date(dt).toLocaleString("it-IT", { day:"2-digit", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit" });
}
function fmtDur(min) { const h=Math.floor(min/60),m=min%60; return h>0?`${h}h${m>0?` ${m}min`:""}` : `${m}min`; }

const STATO_LABELS       = { accettata:"Accettata", rifiutata:"Rifiutata", inElaborazione:"In attesa" };
const STATO_CORSA_LABELS = { scheduled:"Programmato", boarding:"In imbarco", started:"In corso", completed:"Completato", cancelled:"Cancellato" };

export default function BookingsPage() {
  const { loading, ok, error, run } = useAsyncAction();
  const [bookings, setBookings] = useState([]);
  const [filter,   setFilter]   = useState("all");

  const load = () => run(() => getMyPrenotazioni()).then(r => { if (r?.data) setBookings(r.data); });

  useEffect(() => { load(); }, []);

  const cancel = (idV) => run(() => deletePrenotazione(idV), "Prenotazione cancellata.").then(load);

  const filtered = filter === "all" ? bookings : bookings.filter(b => b.stato === filter);

  return (
    <Section title="Le mie prenotazioni" subtitle="Tutte le tue richieste di viaggio">
      <StatusBanner ok={ok} error={error} />

      {/* Filtro tab ─────────────────────────────────── */}
      <div className="tabs" style={{ marginBottom: 14 }}>
        {[["all","🎫 Tutte"],["inElaborazione","⏳ In attesa"],["accettata","✅ Accettate"],["rifiutata","❌ Rifiutate"]].map(([val, lbl]) => (
          <button key={val} className={`tab-btn ${filter === val ? "active" : ""}`} onClick={() => setFilter(val)}>
            {lbl}
          </button>
        ))}
      </div>

      {loading && bookings.length === 0 && <Spinner />}
      {!loading && filtered.length === 0 && <EmptyState title="Nessuna prenotazione trovata." subtitle="Cerca un viaggio e prenota il tuo posto!" />}

      <div className="stack">
        {filtered.map(b => (
          <article key={`${b.idViaggio}-${b.idPasseggero}`} className="trip-card">
            <div style={{ flex: 1 }}>
              <h3 style={{ marginBottom: 6 }}>
                {b.cittaPartenza} → {b.cittaDestinazione}
              </h3>
              <div className="trip-card-meta">
                <span className="chip">{fmtDate(b.dataOraPartenza)}</span>
                <span className="chip">€{Number(b.costo).toFixed(2)}</span>
                {b.tempo && <span className="chip">{fmtDur(b.tempo)}</span>}
                <Badge label={STATO_LABELS[b.stato] || b.stato} type={b.stato} />
                {b.statoCorsa && b.statoCorsa !== "scheduled" && (
                  <Badge label={STATO_CORSA_LABELS[b.statoCorsa] || b.statoCorsa} type={b.statoCorsa} />
                )}
              </div>
              <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>
                Autista: <strong>{b.autistaNome} {b.autistaCognome}</strong>
                {" · "}Prenotato il {fmtDate(b.dataOraPrenotazione)}
              </p>
              {b.stato === "accettata" && b.statoCorsa === "completed" && (
                <p className="success" style={{ fontSize: 12, marginTop: 4 }}>
                  Viaggio completato — puoi lasciare un feedback all'autista!
                </p>
              )}
            </div>
            {b.stato === "inElaborazione" && (
              <button className="sm inline danger" disabled={loading} onClick={() => cancel(b.idViaggio)}>
                Cancella
              </button>
            )}
          </article>
        ))}
      </div>
    </Section>
  );
}
