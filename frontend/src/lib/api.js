import axios from "axios";
import { clearSession, getToken } from "./auth";

const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000" });

api.interceptors.request.use((cfg) => {
  const t = getToken();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
api.interceptors.response.use(
  (r) => r,
  (err) => { if (err?.response?.status === 403) clearSession(); return Promise.reject(err); }
);

// ── Auth ─────────────────────────────────────────────────────────────────────
export const login              = (p)              => api.post("/login", p).then(r => r.data);
export const registerAutista    = (fd)             => api.post("/autisti",   fd, { headers: { "Content-Type": "multipart/form-data" } }).then(r => r.data);
export const registerPasseggero = (p)              => api.post("/passeggeri", p).then(r => r.data);

// ── Profilo ──────────────────────────────────────────────────────────────────
export const getCurrentUser = (role) => {
  if (role === "Autista")   return api.get("/autisti/me").then(r => r.data);
  if (role === "Passeggero") return api.get("/passeggeri/me").then(r => r.data);
  return Promise.resolve({ status: false, message: "Nessun profilo per Admin" });
};
export const updateMyProfile = (role, payload, isFormData = false) => {
  const cfg = isFormData ? { headers: { "Content-Type": "multipart/form-data" } } : {};
  const url = role === "Autista" ? "/autisti/me" : "/passeggeri/me";
  return api.put(url, payload, cfg).then(r => r.data);
};

// ── Viaggi ───────────────────────────────────────────────────────────────────
export const searchViaggi    = (p)  => api.get("/viaggi/search", { params: p }).then(r => r.data);
export const getViaggioById  = (id) => api.get(`/viaggi/${id}`).then(r => r.data);
export const getMyViaggi     = ()   => api.get("/viaggi/mine").then(r => r.data);
export const createViaggio   = (p)  => api.post("/viaggi", p).then(r => r.data);
export const updateViaggio   = (id, p) => api.put(`/viaggi/${id}`, p).then(r => r.data);
export const deleteViaggio   = (id) => api.delete(`/viaggi/${id}`).then(r => r.data);

// ── Prenotazioni ──────────────────────────────────────────────────────────────
export const createPrenotazione       = (id_viaggio)                => api.post("/prenotazioni", { id_viaggio }).then(r => r.data);
export const getMyPrenotazioni        = ()                          => api.get("/prenotazioni/mine").then(r => r.data);
export const getPrenotazioniViaggio   = (idV)                       => api.get(`/prenotazioni/viaggio/${idV}`).then(r => r.data);
export const updateStatoPrenotazione  = (idV, idP, stato)           => api.patch(`/prenotazioni/viaggio/${idV}/passeggero/${idP}`, { stato }).then(r => r.data);
export const deletePrenotazione       = (idV)                       => api.delete(`/prenotazioni/${idV}`).then(r => r.data);

// ── Lifecycle / Waitlist ──────────────────────────────────────────────────────
export const updateRideLifecycle = (idV, status) => api.patch(`/lifecycle/${idV}/status`, { status }).then(r => r.data);
export const joinWaitlist        = (idV)         => api.post(`/lifecycle/${idV}/waitlist`).then(r => r.data);
export const getWaitlistStatus   = (idV)         => api.get(`/lifecycle/${idV}/waitlist/me`).then(r => r.data);

// ── Feedback ──────────────────────────────────────────────────────────────────
export const getFeedbackAutista       = (id) => api.get(`/feedback/autista/${id}`).then(r => r.data);
export const getFeedbackPasseggero    = (id) => api.get(`/feedback/passeggero/${id}`).then(r => r.data);
export const createFeedbackAutista    = (p)  => api.post("/feedback/autista",    p).then(r => r.data);
export const createFeedbackPasseggero = (p)  => api.post("/feedback/passeggero", p).then(r => r.data);
export const getEligibleTargets       = ()   => api.get("/feedback/eligible").then(r => r.data);
export const getMyFeedback            = ()   => api.get("/feedback/me").then(r => r.data);
export const deleteFeedback           = (tipo, id) => api.delete(`/feedback/${tipo}/${id}`).then(r => r.data);

// ── Notifiche ─────────────────────────────────────────────────────────────────
export const getNotifications    = ()   => api.get("/notifications/mine").then(r => r.data);
export const markNotifRead       = (id) => api.patch(`/notifications/${id}/read`).then(r => r.data);
export const markAllNotifsRead   = ()   => api.patch("/notifications/read-all").then(r => r.data);

// ── Chat ──────────────────────────────────────────────────────────────────────
export const getChatMessages    = (idV) => api.get(`/chat/${idV}`).then(r => r.data);
export const sendChatMessage    = (idV, testo) => api.post(`/chat/${idV}`, { testo }).then(r => r.data);
export const getMieiViaggChat   = ()   => api.get("/chat/miei-viaggi").then(r => r.data);

// ── Portafoglio ───────────────────────────────────────────────────────────────
export const getMyWallet   = ()         => api.get("/portafoglio/me").then(r => r.data);
export const topUpWallet   = (importo)  => api.post("/portafoglio/ricarica", { importo }).then(r => r.data);

// ── Analytics ─────────────────────────────────────────────────────────────────
export const getAnalyticsOverview = ()  => api.get("/analytics/overview").then(r => r.data);
export const getMyStats           = ()  => api.get("/analytics/my-stats").then(r => r.data);
export const downloadStoricoPDF   = ()  => api.get("/analytics/storia-pdf", { responseType: "blob" }).then(r => r.data);

// ── Admin ─────────────────────────────────────────────────────────────────────
export const getAutisti      = ()   => api.get("/autisti").then(r => r.data);
export const getPasseggeri   = ()   => api.get("/passeggeri").then(r => r.data);
export const deleteAutista   = (id) => api.delete(`/autisti/${id}`).then(r => r.data);
export const deletePasseggero = (id) => api.delete(`/passeggeri/${id}`).then(r => r.data);
