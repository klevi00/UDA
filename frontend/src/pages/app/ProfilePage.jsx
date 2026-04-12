import { useEffect, useMemo, useState } from "react";
import { getCurrentUser, updateMyProfile } from "../../lib/api";
import { getRole } from "../../lib/auth";
import useAsyncAction from "../../hooks/useAsyncAction";
import { Field, StatusBanner } from "../../components/UI";

export default function ProfilePage() {
  const role = getRole();
  const { loading, ok, error, run } = useAsyncAction();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    numero_telefono: "", casa_automobilistica: "", modello: "",
    targa: "", anno_immatricolazione: "", fotografia: null,
    accettazione_automatica: false
  });

  const BASE   = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";
  const imgSrc = useMemo(() => profile?.fotografia ? `${BASE}/uploads/${profile.fotografia}` : null, [profile, BASE]);

  const load = () => run(() => getCurrentUser(role)).then(res => {
    if (res?.data) {
      setProfile(res.data);
      setForm(p => ({
        ...p,
        numero_telefono: res.data.numeroTelefono || "",
        accettazione_automatica: res.data.accettazioneAutomatica ?? false
      }));
    }
  });

  useEffect(() => { if (role !== "Admin") load(); }, [role]);

  if (role === "Admin") {
    return (
      <div>
        <div className="page-header">
          <h1>Profilo Admin</h1>
          <p>Pannello amministratore</p>
        </div>
        <div className="card">
          <div className="empty">
            <div className="empty-icon">⚙️</div>
            <p style={{ margin: 0, fontWeight: 600 }}>Accesso Admin</p>
            <p className="muted" style={{ marginTop: 4, fontSize: 13 }}>
              Usa la sezione Admin per gestire utenti e contenuti.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const save = () => run(async () => {
    if (role === "Autista") {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => {
        if (k === "accettazione_automatica") { fd.append(k, v); return; }
        if (v !== null && v !== "") fd.append(k, v);
      });
      return updateMyProfile(role, fd, true);
    }
    return updateMyProfile(role, { numero_telefono: form.numero_telefono });
  }, "Profilo aggiornato con successo").then(res => { if (res) load(); });

  const initials = profile
    ? `${profile.nome?.charAt(0) || ""}${profile.cognome?.charAt(0) || ""}`.toUpperCase()
    : "?";

  return (
    <div>
      <div className="page-header">
        <h1>Il mio profilo</h1>
        <p>Gestisci i tuoi dati personali</p>
      </div>

      {/* Profile header card */}
      {profile && (
        <div className="profile-header" style={{ marginBottom: 20 }}>
          {imgSrc
            ? <img className="avatar" src={imgSrc} alt="Foto profilo" />
            : (
              <div style={{
                width: 80, height: 80, borderRadius: "var(--radius)",
                background: "linear-gradient(135deg, var(--brand) 0%, var(--brand-strong) 100%)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 28, fontWeight: 800, color: "#fff",
                boxShadow: "var(--shadow-lg)", flexShrink: 0
              }}>
                {initials}
              </div>
            )
          }
          <div className="profile-info">
            <h2>{profile.nome} {profile.cognome}</h2>
            <p>{profile.email}</p>
            <div className="inline" style={{ marginTop: 6 }}>
              <span className="chip brand">{role}</span>
              {profile.numeroTelefono && (
                <span className="chip">📱 {profile.numeroTelefono}</span>
              )}
              {role === "Autista" && profile.targa && (
                <span className="chip">🚗 {profile.casaAutomobilistica} {profile.modello} · {profile.targa}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit form */}
      <div className="card">
        <h3 style={{ marginBottom: 16 }}>✏️ Modifica dati</h3>
        <StatusBanner ok={ok} error={error} />

        <div className="grid two">
          <Field label="Telefono">
            <input
              value={form.numero_telefono}
              placeholder={profile?.numeroTelefono || "Inserisci telefono"}
              onChange={e => setForm(p => ({ ...p, numero_telefono: e.target.value }))}
            />
          </Field>
          {role === "Autista" && (
            <>
              <Field label="Casa automobilistica">
                <input
                  placeholder={profile?.casaAutomobilistica || "Es. Fiat"}
                  onChange={e => setForm(p => ({ ...p, casa_automobilistica: e.target.value }))}
                />
              </Field>
              <Field label="Modello">
                <input
                  placeholder={profile?.modello || "Es. Panda"}
                  onChange={e => setForm(p => ({ ...p, modello: e.target.value }))}
                />
              </Field>
              <Field label="Targa">
                <input
                  placeholder={profile?.targa || "Es. AB123CD"}
                  onChange={e => setForm(p => ({ ...p, targa: e.target.value }))}
                  style={{ textTransform: "uppercase" }}
                />
              </Field>
              <Field label="Anno immatricolazione">
                <input
                  type="number"
                  placeholder={profile?.annoImmatricolazione || "Es. 2020"}
                  onChange={e => setForm(p => ({ ...p, anno_immatricolazione: e.target.value }))}
                />
              </Field>
              <Field label="Accettazione automatica">
                <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", paddingTop: 6 }}>
                  <input
                    type="checkbox"
                    checked={form.accettazione_automatica}
                    onChange={e => setForm(p => ({ ...p, accettazione_automatica: e.target.checked }))}
                  />
                  <span style={{ fontSize: 13 }}>
                    Accetta le prenotazioni automaticamente
                  </span>
                </label>
              </Field>
              <Field label="Foto profilo">
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => setForm(p => ({ ...p, fotografia: e.target.files?.[0] || null }))}
                />
              </Field>
            </>
          )}
        </div>
        <button style={{ marginTop: 16 }} disabled={loading} onClick={save}>
          {loading ? "Salvataggio..." : "💾 Salva modifiche"}
        </button>
      </div>
    </div>
  );
}
