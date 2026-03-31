import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback, useRef } from "react";
import { getRole, clearSession } from "../lib/auth";
import { getNotifications, markAllNotifsRead, markNotifRead } from "../lib/api";

const NAV = {
  Passeggero: [
    { label: "Dashboard",           path: "/app/dashboard", icon: "📊" },
    { label: "Cerca viaggi",        path: "/app/trips",     icon: "🔍" },
    { label: "Prenotazioni",        path: "/app/bookings",  icon: "🎫" },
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
    { label: "Dashboard",    path: "/app/dashboard", icon: "📊" },
    { label: "Viaggi",       path: "/app/trips",     icon: "🔍" },
    { label: "Miei viaggi",  path: "/app/my-trips",  icon: "🚗" },
    { label: "Prenotazioni", path: "/app/bookings",  icon: "🎫" },
    { label: "Chat",         path: "/app/chat",      icon: "💬" },
    { label: "Portafoglio",  path: "/app/wallet",    icon: "💰" },
    { label: "Feedback",     path: "/app/feedback",  icon: "⭐" },
    { label: "Admin",        path: "/app/admin",     icon: "⚙️" },
    { label: "Profilo",      path: "/app/profile",   icon: "👤" },
  ],
};

export default function AppShell() {
  const role      = getRole();
  const navItems  = NAV[role] || [];
  const navigate  = useNavigate();

  const [notifs,      setNotifs]      = useState([]);
  const [showAll,     setShowAll]     = useState(false);
  const [showNotifs,  setShowNotifs]  = useState(false);
  const notifRef = useRef(null);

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

  /* Close dropdown on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifs(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const unread  = notifs.filter(n => !n.read).length;
  const visible = showAll ? notifs : notifs.slice(0, 6);

  const handleRead = async (n) => {
    if (!n.read) {
      await markNotifRead(n.id);
      setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x));
    }
    if (n.link) { navigate(n.link); setShowNotifs(false); }
  };

  const handleReadAll = async () => {
    await markAllNotifsRead();
    setNotifs(prev => prev.map(x => ({ ...x, read: true })));
  };

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  const roleLabel = { Autista: "Autista", Passeggero: "Passeggero", Admin: "Admin" }[role] || role;

  return (
    <div className="app-shell">
      {/* ── Topbar ─────────────────────────────────────────────────────────── */}
      <header className="topbar">

        {/* Brand */}
        <div className="topbar-brand">
          <div className="topbar-logo-icon">🚗</div>
          <span className="topbar-logo-text">
            BlaBlaCar <em>Urban</em>
          </span>
        </div>

        {/* Navigation */}
        <nav className="topbar-nav">
          {navItems.map(({ label, path, icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) => `topnav-link${isActive ? " active" : ""}`}
            >
              <span className="nav-icon">{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Right actions */}
        <div className="topbar-actions">

          {/* Notification bell + dropdown */}
          <div className="notif-wrap" ref={notifRef}>
            <button
              className="notif-btn"
              onClick={() => setShowNotifs(p => !p)}
              title="Notifiche"
            >
              🔔
              {unread > 0 && <span className="notif-dot">{unread}</span>}
            </button>

            {showNotifs && (
              <div className="notif-panel">
                <div className="notif-panel-head">
                  <span>Notifiche {unread > 0 && <span style={{ color: "var(--brand)", marginLeft: 4 }}>({unread} nuove)</span>}</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    {unread > 0 && (
                      <button className="ghost sm inline" onClick={handleReadAll}>
                        ✓ Tutte lette
                      </button>
                    )}
                    {notifs.length > 6 && (
                      <button className="ghost sm inline" onClick={() => setShowAll(p => !p)}>
                        {showAll ? "Meno" : "Tutte"}
                      </button>
                    )}
                  </div>
                </div>

                <div className="notif-panel-list">
                  {notifs.length === 0 && (
                    <p className="notif-empty">Nessuna notifica</p>
                  )}
                  {visible.map(n => (
                    <div
                      key={n.id}
                      className={`notif-item${n.read ? "" : " unread"}`}
                      onClick={() => handleRead(n)}
                      style={{ cursor: n.link ? "pointer" : "default" }}
                    >
                      <div className="notif-item-title">{n.title}</div>
                      <div className="notif-item-body">{n.body}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Role pill */}
          <div className="role-badge">{roleLabel}</div>

          {/* Logout */}
          <button
            className="logout-btn"
            onClick={handleLogout}
            title="Esci dall'account"
          >
            <span>🚪</span>
          </button>
        </div>
      </header>

      {/* ── Main content ───────────────────────────────────────────────────── */}
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
