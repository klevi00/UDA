import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerAutista, registerPasseggero } from "../lib/api";
import { Field, StatusBanner } from "../components/UI";

const emptyP = { nome:"", cognome:"", numero_serie_carta_identita:"", numero_telefono:"", email:"", password:"" };
const emptyA = { nome:"", cognome:"", data_nascita:"", numero_patente:"", scadenza_patente:"",
                 casa_automobilistica:"", modello:"", targa:"", anno_immatricolazione:"",
                 numero_telefono:"", email:"", password:"", fotografia: null };

export default function RegisterPage() {
  const navigate  = useNavigate();
  const [role,    setRole]    = useState("Passeggero");
  const [loading, setLoading] = useState(false);
  const [msg,     setMsg]     = useState("");
  const [error,   setError]   = useState("");
  const [pForm,   setPForm]   = useState(emptyP);
  const [aForm,   setAForm]   = useState(emptyA);

  const chP = (e) => setPForm(p => ({ ...p, [e.target.name]: e.target.value }));
  const chA = (e) => {
    if (e.target.type === "file") setAForm(p => ({ ...p, fotografia: e.target.files?.[0] || null }));
    else setAForm(p => ({ ...p, [e.target.name]: e.target.value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setMsg(""); setError("");
    try {
      let data;
      if (role === "Passeggero") {
        data = await registerPasseggero(pForm);
      } else {
        const fd = new FormData();
        Object.entries(aForm).forEach(([k,v]) => { if (v !== null && v !== "") fd.append(k, v); });
        data = await registerAutista(fd);
      }
      if (!data?.status) throw new Error(data?.message || "Registrazione fallita");
      setMsg("Registrazione completata! Puoi ora effettuare il login.");
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Errore");
    } finally { setLoading(false); }
  };

  return (
    <div className="auth-wrap">
      {/* Left panel */}
      <div className="auth-left">
        <div className="auth-left-logo">🚗</div>
        <h1>Unisciti a BlaBlaCar Urban</h1>
        <p>Crea il tuo account e inizia a condividere viaggi nella tua città.</p>
        <div className="auth-features">
          <div className="auth-feature">
            <div className="auth-feature-icon">🧍</div>
            <span><strong>Passeggero</strong> — cerca e prenota viaggi facilmente</span>
          </div>
          <div className="auth-feature">
            <div className="auth-feature-icon">🚗</div>
            <span><strong>Autista</strong> — crea viaggi e gestisci i tuoi passeggeri</span>
          </div>
          <div className="auth-feature">
            <div className="auth-feature-icon">💸</div>
            <span>Risparmia sui costi di trasporto ogni giorno</span>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="auth-right">
        <div className="auth-form-wrap" style={{ maxWidth: 520 }}>
          <h2>Crea account 🎉</h2>
          <p className="auth-subtitle">Scegli il tipo di account e compila i dati</p>

          {/* Role selector */}
          <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
            {["Passeggero", "Autista"].map(r => (
              <button
                key={r}
                type="button"
                className={`tab-btn ${role === r ? "active" : ""}`}
                onClick={() => setRole(r)}
                style={{ flex: 1 }}
              >
                {r === "Passeggero" ? "🧍" : "🚗"} {r}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit}>
            {role === "Passeggero" ? (
              <div className="grid two" style={{ gap: 12 }}>
                <Field label="Nome">
                  <input name="nome" required value={pForm.nome} onChange={chP} placeholder="Mario" />
                </Field>
                <Field label="Cognome">
                  <input name="cognome" required value={pForm.cognome} onChange={chP} placeholder="Rossi" />
                </Field>
                <Field label="N. Carta identità">
                  <input name="numero_serie_carta_identita" required value={pForm.numero_serie_carta_identita} onChange={chP} placeholder="AB1234567" />
                </Field>
                <Field label="Telefono">
                  <input name="numero_telefono" required value={pForm.numero_telefono} onChange={chP} placeholder="+39 333 1234567" />
                </Field>
                <Field label="Email">
                  <input name="email" type="email" required value={pForm.email} onChange={chP} placeholder="mario@email.com" />
                </Field>
                <Field label="Password">
                  <input name="password" type="password" required minLength={6} value={pForm.password} onChange={chP} placeholder="Min. 6 caratteri" />
                </Field>
              </div>
            ) : (
              <div className="grid two" style={{ gap: 12 }}>
                <Field label="Nome">
                  <input name="nome" required value={aForm.nome} onChange={chA} placeholder="Mario" />
                </Field>
                <Field label="Cognome">
                  <input name="cognome" required value={aForm.cognome} onChange={chA} placeholder="Rossi" />
                </Field>
                <Field label="Data di nascita">
                  <input name="data_nascita" type="date" required value={aForm.data_nascita} onChange={chA} />
                </Field>
                <Field label="N. Patente">
                  <input name="numero_patente" required value={aForm.numero_patente} onChange={chA} placeholder="AB1234567C" />
                </Field>
                <Field label="Scadenza patente">
                  <input name="scadenza_patente" type="date" required value={aForm.scadenza_patente} onChange={chA} />
                </Field>
                <Field label="Casa automobilistica">
                  <input name="casa_automobilistica" required value={aForm.casa_automobilistica} onChange={chA} placeholder="Fiat" />
                </Field>
                <Field label="Modello">
                  <input name="modello" required value={aForm.modello} onChange={chA} placeholder="Panda" />
                </Field>
                <Field label="Targa">
                  <input name="targa" required value={aForm.targa} onChange={chA} placeholder="AB123CD" style={{ textTransform: "uppercase" }} />
                </Field>
                <Field label="Anno immatricolazione">
                  <input name="anno_immatricolazione" type="number" required value={aForm.anno_immatricolazione} onChange={chA} placeholder="2020" />
                </Field>
                <Field label="Telefono">
                  <input name="numero_telefono" required value={aForm.numero_telefono} onChange={chA} placeholder="+39 333 1234567" />
                </Field>
                <Field label="Email">
                  <input name="email" type="email" required value={aForm.email} onChange={chA} placeholder="mario@email.com" />
                </Field>
                <Field label="Password">
                  <input name="password" type="password" required minLength={6} value={aForm.password} onChange={chA} placeholder="Min. 6 caratteri" />
                </Field>
                <Field label="Foto profilo (opzionale)" style={{ gridColumn: "span 2" }}>
                  <input name="fotografia" type="file" accept="image/*" onChange={chA} />
                </Field>
              </div>
            )}

            <div style={{ marginTop: 16 }}>
              <StatusBanner ok={msg} error={error} />
              <button type="submit" disabled={loading} style={{ marginTop: 12 }}>
                {loading ? "Registrazione in corso..." : "Crea account →"}
              </button>
            </div>
          </form>

          <p style={{ marginTop: 16, textAlign: "center", color: "var(--muted)", fontSize: 14 }}>
            Hai già un account?{" "}
            <Link to="/login" style={{ color: "var(--brand)", fontWeight: 600, textDecoration: "none" }}>
              Accedi
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
