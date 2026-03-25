import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getChatMessages, getMieiViaggChat, sendChatMessage } from "../../lib/api";
import { getRole } from "../../lib/auth";
import { EmptyState, Spinner } from "../../components/UI";

function fmtTime(dt) {
  return new Date(dt).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
}
function fmtDate(dt) {
  return new Date(dt).toLocaleDateString("it-IT", { day: "2-digit", month: "short", year: "numeric" });
}
function fmtPartenza(dt) {
  return new Date(dt).toLocaleString("it-IT", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

// ── Lista viaggi con chat disponibili ────────────────────────────────────────
function TripList({ onSelect }) {
  const [viaggi,  setViaggi]  = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMieiViaggChat()
      .then(r => setViaggi(r?.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;
  if (viaggi.length === 0) return (
    <EmptyState
      title="Nessuna chat disponibile"
      subtitle="Potrai chattare con l'autista o i passeggeri dopo che una prenotazione è stata accettata."
    />
  );

  return (
    <div className="stack">
      {viaggi.map(v => (
        <button
          key={v.id}
          className="ghost inline"
          style={{ justifyContent: "space-between", padding: "14px 16px", borderRadius: "var(--radius-sm)", border: "1.5px solid var(--line)", background: "var(--card)", textAlign: "left", width: "100%" }}
          onClick={() => onSelect(v.id)}
        >
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>
              {v.citta_partenza} → {v.citta_destinazione}
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 3 }}>
              {fmtPartenza(v.data_ora_partenza)} · <span className={`badge ${v.stato_corsa}`} style={{ fontSize: 10 }}>{v.stato_corsa}</span>
            </div>
          </div>
          {Number(v.num_messaggi) > 0 && (
            <span style={{ background: "var(--brand-light)", color: "var(--brand)", borderRadius: 20, padding: "2px 10px", fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
              💬 {v.num_messaggi}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

// ── Finestra chat per un viaggio ─────────────────────────────────────────────
function ChatWindow({ idViaggio, onBack }) {
  const role     = getRole();
  const bottomRef = useRef(null);
  const [data,    setData]    = useState(null);
  const [testo,   setTesto]   = useState("");
  const [sending, setSending] = useState(false);
  const [error,   setError]   = useState("");

  const load = () =>
    getChatMessages(idViaggio)
      .then(r => { if (r?.data) setData(r.data); })
      .catch(() => {});

  useEffect(() => {
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [idViaggio]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messaggi]);

  const send = async (e) => {
    e.preventDefault();
    if (!testo.trim()) return;
    setSending(true); setError("");
    try {
      await sendChatMessage(idViaggio, testo.trim());
      setTesto("");
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || "Errore nell'invio");
    } finally { setSending(false); }
  };

  if (!data) return <Spinner />;

  const { viaggio, messaggi } = data;

  // Raggruppa messaggi per data
  const grouped = messaggi.reduce((acc, m) => {
    const day = new Date(m.created_at).toLocaleDateString("it-IT");
    if (!acc[day]) acc[day] = [];
    acc[day].push(m);
    return acc;
  }, {});

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 140px)", minHeight: 400 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", background: "var(--card)", border: "1px solid var(--line)", borderRadius: "var(--radius) var(--radius) 0 0", flexShrink: 0 }}>
        <button className="ghost sm inline" style={{ width: "auto" }} onClick={onBack}>← Indietro</button>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>
            {viaggio.citta_partenza} → {viaggio.citta_destinazione}
          </div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>
            {fmtPartenza(viaggio.data_ora_partenza)} · <span className={`badge ${viaggio.stato_corsa}`} style={{ fontSize: 10 }}>{viaggio.stato_corsa}</span>
          </div>
        </div>
        <div style={{ fontSize: 12, color: "var(--muted)" }}>{messaggi.length} messaggi</div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: 16, background: "var(--bg)", display: "flex", flexDirection: "column", gap: 4 }}>
        {messaggi.length === 0 && (
          <div style={{ textAlign: "center", color: "var(--muted)", fontSize: 13, marginTop: 32 }}>
            Nessun messaggio ancora. Scrivi il primo! 👋
          </div>
        )}

        {Object.entries(grouped).map(([day, msgs]) => (
          <div key={day}>
            {/* Day separator */}
            <div style={{ textAlign: "center", margin: "12px 0 8px" }}>
              <span style={{ fontSize: 11, color: "var(--muted)", background: "var(--bg-soft)", padding: "2px 12px", borderRadius: 20, border: "1px solid var(--line)" }}>
                {day}
              </span>
            </div>
            {msgs.map(m => {
              const isMe = m.ruolo_mittente === role;
              return (
                <div key={m.id} style={{ display: "flex", justifyContent: isMe ? "flex-end" : "flex-start", marginBottom: 6 }}>
                  <div style={{
                    maxWidth: "70%",
                    background: isMe ? "var(--brand)" : "var(--card)",
                    color: isMe ? "#fff" : "var(--text)",
                    borderRadius: isMe ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                    padding: "10px 14px",
                    border: isMe ? "none" : "1px solid var(--line)",
                    boxShadow: "var(--shadow-sm)"
                  }}>
                    {!isMe && (
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--brand)", marginBottom: 4 }}>
                        {m.nome_mittente} · {m.ruolo_mittente}
                      </div>
                    )}
                    <div style={{ fontSize: 14, lineHeight: 1.45 }}>{m.testo}</div>
                    <div style={{ fontSize: 10, marginTop: 4, opacity: .7, textAlign: "right" }}>
                      {fmtTime(m.created_at)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={send} style={{ display: "flex", gap: 8, padding: "12px 14px", background: "var(--card)", border: "1px solid var(--line)", borderRadius: "0 0 var(--radius) var(--radius)", flexShrink: 0 }}>
        {error && <div style={{ color: "var(--danger)", fontSize: 12, position: "absolute", marginTop: -20 }}>{error}</div>}
        <input
          value={testo}
          onChange={e => setTesto(e.target.value)}
          placeholder="Scrivi un messaggio..."
          style={{ flex: 1 }}
          disabled={sending}
          autoComplete="off"
        />
        <button type="submit" className="inline" disabled={sending || !testo.trim()} style={{ width: "auto", minWidth: 80 }}>
          {sending ? "..." : "Invia ✉️"}
        </button>
      </form>
    </div>
  );
}

// ── Pagina principale chat ───────────────────────────────────────────────────
export default function ChatPage() {
  const { idViaggio: paramId } = useParams();
  const navigate = useNavigate();
  const [selectedId, setSelectedId] = useState(paramId ? Number(paramId) : null);

  const handleSelect = (id) => {
    setSelectedId(id);
    navigate(`/app/chat/${id}`, { replace: true });
  };

  const handleBack = () => {
    setSelectedId(null);
    navigate("/app/chat", { replace: true });
  };

  return (
    <div>
      <div className="page-header">
        <h1>💬 Chat</h1>
        <p>Messaggia con autisti e passeggeri dei tuoi viaggi</p>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {selectedId
          ? <ChatWindow idViaggio={selectedId} onBack={handleBack} />
          : (
            <div style={{ padding: 20 }}>
              <TripList onSelect={handleSelect} />
            </div>
          )
        }
      </div>
    </div>
  );
}
