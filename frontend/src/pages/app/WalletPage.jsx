import { useEffect, useState } from "react";
import { downloadStoricoPDF, getMyWallet, topUpWallet } from "../../lib/api";
import { getRole } from "../../lib/auth";
import useAsyncAction from "../../hooks/useAsyncAction";
import { EmptyState, Spinner, StatusBanner } from "../../components/UI";

const TIPO_CONFIG = {
  ricarica:  { icon: "⬆️", color: "var(--ok)",      label: "Ricarica",  sign: "+" },
  pagamento: { icon: "💸", color: "var(--danger)",   label: "Pagamento", sign: "-" },
  rimborso:  { icon: "↩️", color: "var(--ok)",       label: "Rimborso",  sign: "+" },
  incasso:   { icon: "💰", color: "#7C3AED",         label: "Incasso",   sign: "+" },
};

function fmtDate(dt) {
  return new Date(dt).toLocaleString("it-IT", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function WalletPage() {
  const role = getRole();
  const { loading, ok, error, run } = useAsyncAction();
  const [wallet,    setWallet]    = useState(null);
  const [importo,   setImporto]   = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError,   setPdfError]   = useState("");

  const loadWallet = () =>
    run(() => getMyWallet()).then(r => { if (r?.data) setWallet(r.data); });

  useEffect(() => { loadWallet(); }, []);

  const handleTopUp = () => {
    const v = parseFloat(importo);
    if (!v || v <= 0) return;
    run(() => topUpWallet(v), `+€${v.toFixed(2)} aggiunti al portafoglio!`)
      .then(r => { if (r) { setImporto(""); loadWallet(); } });
  };

  const handleDownloadPDF = async () => {
    setPdfLoading(true); setPdfError("");
    try {
      const blob = await downloadStoricoPDF();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `storico_viaggi.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setPdfError("Errore nel download del PDF. Riprova.");
    } finally { setPdfLoading(false); }
  };

  const saldo = wallet ? parseFloat(wallet.saldo) : 0;
  const transazioni = wallet?.transazioni || [];

  return (
    <div>
      <div className="page-header">
        <h1>💰 Portafoglio</h1>
        <p>Gestisci il tuo saldo virtuale e scarica lo storico dei tuoi viaggi</p>
      </div>

      {/* Saldo card */}
      <div style={{
        background: "linear-gradient(135deg, var(--brand) 0%, var(--brand-strong) 100%)",
        borderRadius: "var(--radius)",
        padding: "28px 28px",
        marginBottom: 20,
        color: "#fff",
        boxShadow: "var(--shadow-lg)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 16
      }}>
        <div>
          <div style={{ fontSize: 13, opacity: .8, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em" }}>
            Saldo disponibile
          </div>
          <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: "-2px", lineHeight: 1.1, marginTop: 6 }}>
            €{saldo.toFixed(2)}
          </div>
          <div style={{ fontSize: 12, opacity: .7, marginTop: 6 }}>
            {role} · Portafoglio virtuale BlaBlaCar Urban
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <input
            type="number"
            min="1" max="10000" step="0.5"
            value={importo}
            onChange={e => setImporto(e.target.value)}
            placeholder="€ importo"
            style={{ width: 120, background: "rgba(255,255,255,.2)", border: "1px solid rgba(255,255,255,.3)", color: "#fff", borderRadius: "var(--radius-sm)" }}
          />
          <button
            className="inline"
            disabled={loading || !importo}
            onClick={handleTopUp}
            style={{ background: "#fff", color: "var(--brand)", fontWeight: 700, width: "auto" }}
          >
            {loading ? "..." : "⬆️ Ricarica"}
          </button>
        </div>
      </div>

      <StatusBanner ok={ok} error={error} />

      {/* PDF storico */}
      <div className="card" style={{ marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>📄 Storico viaggi PDF</div>
          <div style={{ color: "var(--muted)", fontSize: 13, marginTop: 3 }}>
            Scarica un report completo di tutti i tuoi viaggi ed il dettaglio delle spese
          </div>
          {pdfError && <div style={{ color: "var(--danger)", fontSize: 12, marginTop: 4 }}>⚠️ {pdfError}</div>}
        </div>
        <button
          className="inline"
          onClick={handleDownloadPDF}
          disabled={pdfLoading}
          style={{ width: "auto", minWidth: 160 }}
        >
          {pdfLoading ? "Generazione..." : "⬇️ Scarica PDF"}
        </button>
      </div>

      {/* Transazioni */}
      <div className="card">
        <h3 style={{ margin: "0 0 16px" }}>📋 Ultime transazioni</h3>

        {!wallet && <Spinner />}

        {wallet && transazioni.length === 0 && (
          <EmptyState
            title="Nessuna transazione"
            subtitle="Le tue transazioni appariranno qui dopo il primo pagamento."
          />
        )}

        {transazioni.map(t => {
          const cfg   = TIPO_CONFIG[t.tipo] || { icon: "💳", color: "var(--muted)", label: t.tipo, sign: "" };
          const segno = t.tipo === "pagamento" ? "-" : "+";
          const rotta = t.citta_partenza ? `${t.citta_partenza} → ${t.citta_destinazione}` : "";
          return (
            <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: "1px solid var(--line)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: "50%",
                  background: t.tipo === "pagamento" ? "var(--danger-light)" : "var(--ok-light)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 18, flexShrink: 0
                }}>
                  {cfg.icon}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{cfg.label}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    {t.descrizione || rotta || "—"}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
                    {fmtDate(t.created_at)}
                  </div>
                </div>
              </div>
              <div style={{ fontWeight: 800, fontSize: 16, color: cfg.color, flexShrink: 0 }}>
                {segno}€{parseFloat(t.importo).toFixed(2)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
