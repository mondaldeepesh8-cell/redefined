import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApp } from "../../context/AppContext.jsx";
import Logo from "../common/Logo.jsx";
import { cx } from "../../utils/format.js";

/* ------------------------------------------------------------ Header */
export function Header() {
  const { user } = useAuth();
  const { lowInternet, setLowInternet, online, notifCount, location, locationLoading, fetchCurrentLocation } = useApp();
  const navigate = useNavigate();
  const locName = location?.name || (user && user.location ? user.location.name : "Bankura");

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Logo size={30} />
        <button
          className={cx("topbar-loc-btn", locationLoading && "loading")}
          onClick={fetchCurrentLocation}
          title="Click to fetch your current GPS location and update nearby healthcare recommendations"
          aria-label="Fetch current location"
        >
          {locationLoading ? "📡 Detecting Location…" : `📍 ${locName}`}
        </button>
        <div className="topbar-actions">
          <button
            className={cx("lownet-toggle", lowInternet && "on")}
            onClick={() => setLowInternet(!lowInternet)}
            aria-pressed={lowInternet}
            title="Low Internet Mode — reduces data usage"
          >
            {lowInternet ? "🪫 Low Mode ON" : "📶 Low Mode"}
          </button>
          <div className="bell-wrap">
            <button
              className="icon-btn"
              onClick={() => navigate("/notifications")}
              aria-label={`Notifications (${notifCount} unread)`}
            >
              🔔
              {notifCount > 0 && <span className="bell-dot">{notifCount > 9 ? "9+" : notifCount}</span>}
            </button>
          </div>
          <button
            className="icon-btn"
            onClick={() => navigate("/status")}
            aria-label="My Status"
            title="My Status"
          >
            📊
          </button>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------ Nav links */
const ALL_LINKS = [
  { to: "/dashboard", icon: "🏠", label: "Home" },
  { to: "/hospitals", icon: "🛏️", label: "Hospital Beds" },
  { to: "/doctors", icon: "👩‍⚕️", label: "Find Doctors" },
  { to: "/consultation", icon: "📹", label: "Video Consult" },
  { to: "/ambulance", icon: "🚑", label: "Ambulance" },
  { to: "/medicines", icon: "💊", label: "My Medicines" },
  { to: "/ai-assistant", icon: "🤖", label: "AI Assistant" },
  { to: "/status", icon: "📊", label: "My Status" },
  { to: "/records", icon: "🗂️", label: "Health Records" },
  { to: "/notifications", icon: "🔔", label: "Notifications" },
  { to: "/doctor", icon: "🩺", label: "Doctor Portal" },
  { to: "/admin", icon: "⚙️", label: "Admin Portal" },
];

/* ------------------------------------------------------------ Sidebar (desktop) */
export function Sidebar() {
  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="brand-row">
        <Logo size={34} withText />
      </div>
      {ALL_LINKS.map((l) => (
        <NavLink key={l.to} to={l.to} className={({ isActive }) => cx("nav-link", isActive && "active")}>
          <span className="nav-ico">{l.icon}</span>
          {l.label}
        </NavLink>
      ))}
      <div className="sidebar-foot">
        ResQRoute · Smart India Hackathon 2026
        <br />
        Direct Access Enabled
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------ BottomNav (mobile) */
const BOTTOM_ITEMS = [
  { to: "/dashboard", icon: "🏠", label: "Home" },
  { to: "/hospitals", icon: "🛏️", label: "Beds" },
  { to: "/doctors", icon: "👩‍⚕️", label: "Doctors" },
  { to: "/ambulance", icon: "🚑", label: "Ambulance" },
  { to: "/medicines", icon: "💊", label: "Medicines" },
  { to: "/status", icon: "📊", label: "Status" },
];

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Bottom navigation">
      {BOTTOM_ITEMS.map((it) => (
        <NavLink
          key={it.to}
          to={it.to}
          className={({ isActive }) => cx("bn-item", isActive && "active")}
        >
          <span className="bn-ico">{it.icon}</span>
          {it.label}
        </NavLink>
      ))}
    </nav>
  );
}

