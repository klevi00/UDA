import { useEffect, useState } from "react";
import { createViaggio, deleteViaggio, getMyViaggi, getPrenotazioniViaggio,
         updateRideLifecycle, updateStatoPrenotazione, updateViaggio } from "../../lib/api";
import useAsyncAction from "../../hooks/useAsyncAction";
import { Badge, EmptyState, Field, Section, StatusBanner } from "../../components/UI";

const EMPTY_FORM = { citta_partenza:"", citta_destinazione:"", data_ora_partenza:"", costo:"", tempo:"", max_passeggeri:"4" };

const STATUS_LABELS = { scheduled:"Programmato", boarding:"In imbarco", started:"In corso", completed:"Completato", cancelled:"Cancellato" };

function fmtDate(dt) { return new Date(dt).toLocaleString("it-IT", { day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" }); }
function fmtDur(min) { const h=Math.floor(min/60),m=min%60; return h>0?`${h}h${m>0?` ${m}min`:""}` : `${m}min`; }

export default function MyTripsPage() {
  const { loading, ok, error, run } = useAsyncAction();
  const [trips,    setTrips]    = useState([]);
  const [form,     setForm]     = useState(EMPTY_FORM);
  const [selected, setSelected] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [editTrip, setEditTrip] = useState(null);

  const loadTrips = () => run(() => getMyViaggi()).then(r => { if (r?.data) setTrips(r.data); });

  useEffect(() => { loadTrips(); }, []);

  const openBookings = (trip) => {
    setSelected(trip);
    setEditTrip({ ...trip });
    run(() => getPrenotazioniViaggio(trip.id)).then(r => setBookings(r?.data || []));
  };

  const reloadBookings = (tripId) =>
    run(() => getPrenotazioniViaggio(tripId)).then(r => setBookings(r?.data || []));

  const changeStatus = async (tripId, status) => {
    const label = STATUS_LABELS[status] || status;
    if (!window.confirm(`Impostare lo stato del viaggio su "${label}"?`)) return;
    await run(() => updateRideLifecycle(tripId, status), `Stato aggiornato: ${label}`);
    loadTrips();
  };

  return (
    <Section title="I miei viaggi" subtitle="Crea e gestisci i tuoi viaggi come autista">
      <StatusBanner ok={ok} error={error} />

      {/* ── Crea viaggio ─────────────────────────────── */}
      <div className="card-sub">
        <h3 style={{ margin:"0 0 12px" }}>Nuovo viaggio</h3>
        <div className="grid three" style={{ gap: 10 }}>
          <Field label="Città di partenza"><input value={form.citta_partenza} onChange={e => setForm(p => ({ ...p, citta_partenza: e.target.value }))} /></Field>
          <Field label="Città di destinazione"><input value={form.citta_destinazione} onChange={e => setForm(p => ({ ...p, citta_destinazione: e.target.value }))} /></Field>
          <Field label="Data e ora partenza"><input type="datetime-local" value={form.data_ora_partenza} onChange={e => setForm(p => ({ ...p, data_ora_partenza: e.target.value }))} /></Field>
          <Field label="Costo (€)"><input type="number" min="0" step="0.5" value={form.costo} onChange={e => setForm(p => ({ ...p, costo: e.target.value }))} /></Field>
          <Field label="Durata (minuti)"><input type="number" min="1" value={form.tempo} onChange={e => setForm(p => ({ ...p, tempo: e.target.value }))} /></Field>
          <Field label="Posti disponibili (1-8)"><input type="number" min="1" max="8" value={form.max_passeggeri} onChange={e => setForm(p => ({ ...p, max_passeggeri: e.target.value }))} /></Field>
        </div>
        <button style={{ marginTop: 12 }} disabled={loading} onClick={() =>
          run(() => createViaggio(form), "Viaggio creato!").then(r => { if (r) { setForm(EMPTY_FORM); loadTrips(); } })
        }>
          Crea viaggio
        </button>
      </div>

      {/* ── Lista viaggi ─────────────────────────────── */}
      {trips.length === 0 && <EmptyState title="Nessun viaggio creato ancora." subtitle="Usa il modulo sopra per creare il primo viaggio." />}
      <div className="stack">
        {trips.map(t => {
          const accettati = t.passeggeriAccettati ?? 0;
          const max       = t.maxPasseggeri ?? 4;
          return (
            <article key={t.id} className="trip-card">
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ marginBottom: 4 }}>#{t.id} {t.cittaPartenza} → {t.cittaDestinazione}</h3>
                <div className="trip-card-meta">
                  <span className="chip">{fmtDate(t.dataOraPartenza)}</span>
                  <span className="chip">€{Number(t.costo).toFixed(2)}</span>
                  <span className="chip">{fmtDur(t.tempo)}</span>
                  <span className="chip">{accettati}/{max} passeggeri</span>
                  <Badge label={STATUS_LABELS[t.statoCorsac] || t.statoCorsac} type={t.statoCorsac} />
                </div>
              </div>
              <div className="inline" style={{ flexShrink: 0, gap: 8 }}>
                <select
                  style={{ width: 150, padding: "6px 8px", fontSize: 12 }}
                  defaultValue=""
                  onChange={e => { if (e.target.value) { changeStatus(t.id, e.target.value); e.target.value=""; } }}
                >
                  <option value="" disabled>Cambia stato...</option>
                  {["scheduled","boarding","started","completed","cancelled"].map(s => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
                <button className="sm inline ghost" onClick={() => openBookings(t)}>
                  Prenotazioni
                </button>
                <button className="sm inline danger" disabled={loading}
                  onClick={() => run(() => deleteViaggio(t.id), "Viaggio eliminato").then(loadTrips)}>
                  Elimina
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* ── Pannello prenotazioni ─────────────────────── */}
      {selected && (
        <div className="card-sub" style={{ marginTop: 20 }}>
          <div className="inline" style={{ justifyContent: "space-between", marginBottom: 12 }}>
            <h3 style={{ margin: 0 }}>Gestione viaggio #{selected.id}</h3>
            <button className="sm inline ghost" onClick={() => setSelected(null)}>Chiudi</button>
          </div>

          {/* Modifica dati viaggio */}
          {editTrip && (
            <>
              <h4 style={{ margin: "0 0 10px" }}>Modifica dati</h4>
              <div className="grid three" style={{ gap: 10, marginBottom: 12 }}>
                <Field label="Partenza"><input defaultValue={editTrip.cittaPartenza} onChange={e => setEditTrip(p => ({ ...p, cittaPartenza: e.target.value }))} /></Field>
                <Field label="Destinazione"><input defaultValue={editTrip.cittaDestinazione} onChange={e => setEditTrip(p => ({ ...p, cittaDestinazione: e.target.value }))} /></Field>
                <Field label="Costo (€)"><input type="number" defaultValue={editTrip.costo} onChange={e => setEditTrip(p => ({ ...p, costo: e.target.value }))} /></Field>
                <Field label="Durata (min)"><input type="number" defaultValue={editTrip.tempo} onChange={e => setEditTrip(p => ({ ...p, tempo: e.target.value }))} /></Field>
                <Field label="Posti (1-8)"><input type="number" min="1" max="8" defaultValue={editTrip.maxPasseggeri} onChange={e => setEditTrip(p => ({ ...p, maxPasseggeri: e.target.value }))} /></Field>
              </div>
              <button className="sm inline" disabled={loading} onClick={() =>
                run(() => updateViaggio(editTrip.id, {
                  citta_partenza: editTrip.cittaPartenza, citta_destinazione: editTrip.cittaDestinazione,
                  data_ora_partenza: editTrip.dataOraPartenza, costo: editTrip.costo,
                  tempo: editTrip.tempo, max_passeggeri: editTrip.maxPasseggeri, pieno: editTrip.pieno ?? false
                }), "Viaggio aggiornato").then(loadTrips)
              }>
                Salva modifiche
              </button>
              <div className="divider" />
            </>
          )}

          {/* Lista prenotazioni */}
          <h4 style={{ margin: "0 0 10px" }}>Richieste di prenotazione</h4>
          {bookings.length === 0 && <EmptyState title="Nessuna prenotazione per questo viaggio." />}
          {bookings.map(b => (
            <div key={`${b.idViaggio}-${b.idPasseggero}`} className="booking-row">
              <div>
                <strong>{b.nome} {b.cognome}</strong>
                <span className="muted" style={{ marginLeft: 8, fontSize: 12 }}>{b.email} · {b.numeroTelefono}</span>
                <div style={{ marginTop: 4 }}><Badge label={b.stato} type={b.stato} /></div>
              </div>
              {b.stato === "inElaborazione" && (
                <div className="inline" style={{ gap: 8 }}>
                  <button className="sm inline" disabled={loading} onClick={() =>
                    run(() => updateStatoPrenotazione(b.idViaggio, b.idPasseggero, "accettata"), "Prenotazione accettata!")
                      .then(() => reloadBookings(selected.id))
                  }>Accetta</button>
                  <button className="sm inline danger" disabled={loading} onClick={() =>
                    run(() => updateStatoPrenotazione(b.idViaggio, b.idPasseggero, "rifiutata"), "Prenotazione rifiutata.")
                      .then(() => reloadBookings(selected.id))
                  }>Rifiuta</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}
