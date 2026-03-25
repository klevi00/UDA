import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import { getRole } from "../lib/auth";
import { getNotifications, markAllNotifsRead, markNotifRead } from "../lib/api";

const NAV = {
  Passeggero: [
    { label: "Dashboard",           path: "/app/dashboard", icon: "📊" },
    { label: "Cerca viaggi",        path: "/app/trips",     icon: "🔍" },
    { label: "Le mie prenotazioni", path: "/app/bookings",  icon: "🎫" },
    { label: "Chat",                path: "/app/chat",      icon: "💬" },
    { label: "Portafoglio",         path: "/app/wallet",    icon: "💰" },
    { label: "Feedback",            path: "/app/feedback",  icon: "⭐" },
    { label: "Profilo",             path: "/app/profile",   icon: "👤" },
  ],
  Autista: [
    { label: "Dashboard",    path: "/app/dashboard", icon: "📊" },
    { label: "I miei viaggi",path: "/app/my-trips",  icon: "🚗" },
    { label: "Cerca viaggi", path: "/app/trips",     icon: "🔍" },
    { label: "Chat",         path: "/app/chat",      icon: "💬" },
    { label: "Portafoglio",  path: "/app/wallet",    icon: "💰" },
    { label: "Feedback",     path: "/app/feedback",  icon: "⭐" },
    { label: "Profilo",      path: "/app/profile",   icon: "👤" },
  ],
  Admin: [
    { label: "Dashboard",          path: "/app/dashboard", icon: "📊" },
    { label: "Cerca viaggi",       path: "/app/trips",     icon: "🔍" },
    { label: "I miei viaggi",      path: "/app/my-trips",  icon: "🚗" },
    { label: "Prenotazioni",       path: "/app/bookings",  icon: "🎫" },
    { label: "Chat",               path: "/app/chat",      icon: "💬" },
    { label: "Portafoglio",        path: "/app/wallet",    icon: "💰" },
    { label: "Feedback",           path: "/app/feedback",  icon: "⭐" },
    { label: "Admin",              path: "/app/admin",     icon: "⚙️" },
    { label: "Profilo",            path: "/app/profile",   icon: "👤" },
  ],
};

export default function AppShell() {
  const role     = getRole();
  const navItems = NAV[role] || [];
  const [notifs,  setNotifs]  = useState([]);
  const [showAll, setShowAll] = useState(false);

  const loadNotifs = useCallback(() => {
    getNotifications()
      .then(r => setNotifs(r?.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadNotifs();
    const id = setInterval(loadNotifs, 30000);
    return () => clearInterval(id);
  }, [loadNotifs]);

  const unread  = notifs.filter(n => !n.read).length;
  const visible = showAll ? notifs : notifs.slice(0, 5);

  const handleRead = async (n) => {
    if (!n.read) {
      await markNotifRead(n.id);
      setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x));
    }
    if (n.link) navigate(n.link);
  };

  const handleReadAll = async () => {
    await markAllNotifsRead();
    setNotifs(prev => prev.map(x => ({ ...x, read: true })));
  };

  const roleLabel = { Autista: "Autista", Passeggero: "Passeggero", Admin: "Amministratore" }[role] || role;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        {/* Brand */}
        <div className="sidebar-brand">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">🚗</div>
            BlaBlaCar Urban
          </div>
          <div className="sidebar-role">{roleLabel}</div>
        </div>

        {/* Navigation */}
        <nav className="menu">
          <div className="menu-section-label">Navigazione</div>
          {navItems.map(({ label, path, icon }) => (
            <NavLink key={path} to={path} className={({ isActive }) => isActive ? "active" : ""}>
              <span className="nav-icon">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Notifications */}
        <div className="notif-section">
          <div className="notif-header">
            <span className="notif-title">
              🔔 Notifiche {unread > 0 && <span className="notif-badge">{unread}</span>}
            </span>
            <div className="inline" style={{ gap: 4 }}>
              {unread > 0 && (
                <button className="ghost btn-tiny inline" style={{ border: "none", color: "rgba(255,255,255,.5)", fontSize: 10 }} onClick={handleReadAll}>
                  ✓ Tutte lette
                </button>
              )}
              {notifs.length > 5 && (
                <button className="ghost btn-tiny inline" style={{ border: "none", color: "rgba(255,255,255,.5)", fontSize: 10 }} onClick={() => setShowAll(p => !p)}>
                  {showAll ? "Meno" : "Tutte"}
                </button>
              )}
            </div>
          </div>
          <div className="notif-list">
            {notifs.length === 0 && <p className="notif-empty">Nessuna notifica</p>}
            {visible.map(n => (
              <div key={n.id} className={`notif-item ${n.read ? "" : "unread"}`} onClick={() => handleRead(n)} style={{ cursor: n.link ? "pointer" : "default" }}>
                <div className="notif-item-title">{n.title}</div>
                <div className="notif-item-body">{n.body}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Logout */}
        <div className="sidebar-footer">
          <a className="logout-link" href="/logout">
            <span>🚪</span> Esci dall'account
          </a>
        </div>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
