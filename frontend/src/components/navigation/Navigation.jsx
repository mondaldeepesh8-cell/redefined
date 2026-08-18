import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useApp } from "../../context/AppContext.jsx";
import Logo from "../common/Logo.jsx";
import { cx } from "../../utils/format.js";

/* ------------------------------------------------------------ Header */
export function Header() {
  const { user, logout } = useAuth();
  const { lowInternet, setLowInternet, online, notifCount } = useApp();
  const navigate = useNavigate();
  const loc = user && user.location ? user.location.name : "Bankura";

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Logo size={30} />
        <span className="topbar-loc" title="Your location">
          {online ? `📍 ${loc}` : "📡 Offline — using saved data"}
        </span>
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
            onClick={() => navigate(user && user.role === "patient" ? "/status" : "/")}
            aria-label="My profile"
          >
            👤
          </button>
          <button
            className="btn btn-sm btn-ghost"
            onClick={() => {
              logout();
              navigate("/");
            }}
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------ Nav links */
const PATIENT_LINKS = [
  { to: "/dashboard", icon: "🏠", label: "Home" },
  { to: "/hospitals", icon: "🛏️", label: "Hospital Beds" },
  { to: "/doctors", icon: "👩‍⚕️", label: "Doctors" },
  { to: "/consultation", icon: "📹", label: "Consultation" },
  { to: "/ambulance", icon: "🚑", label: "Ambulance" },
  { to: "/medicines", icon: "💊", label: "My Medicines" },
  { to: "/ai-assistant", icon: "🤖", label: "AI Assistant" },
  { to: "/status", icon: "📊", label: "My Status" },
  { to: "/records", icon: "🗂️", label: "Health Records" },
  { to: "/notifications", icon: "🔔", label: "Notifications" },
];

const DOCTOR_LINKS = [
  { to: "/doctor", icon: "🏥", label: "Dashboard" },
  { to: "/hospitals", icon: "🛏️", label: "Hospitals" },
  { to: "/medicines", icon: "💊", label: "Prescriptions" },
  { to: "/notifications", icon: "🔔", label: "Notifications" },
];

const ADMIN_LINKS = [
  { to: "/admin", icon: "🏥", label: "Admin Dashboard" },
  { to: "/hospitals", icon: "🛏️", label: "Hospitals" },
  { to: "/doctors", icon: "👩‍⚕️", label: "Doctors" },
  { to: "/notifications", icon: "🔔", label: "Notifications" },
];

function linksForRole(role) {
  if (role === "doctor") return DOCTOR_LINKS;
  if (role === "admin") return ADMIN_LINKS;
  return PATIENT_LINKS;
}

/* ------------------------------------------------------------ Sidebar (desktop) */
export function Sidebar() {
  const { user } = useAuth();
  const links = linksForRole(user ? user.role : "patient");
  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="brand-row">
        <Logo size={34} withText />
      </div>
      {links.map((l) => (
        <NavLink key={l.to} to={l.to} className={({ isActive }) => cx("nav-link", isActive && "active")}>
          <span className="nav-ico">{l.icon}</span>
          {l.label}
        </NavLink>
      ))}
      <div className="sidebar-foot">
        ResQRoute · Smart India Hackathon 2026
        <br />
        Demo data — not live hospital data.
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------ BottomNav (mobile) */
export function BottomNav() {
  const { user } = useAuth();
  const role = user ? user.role : "patient";
  let items;
  if (role === "doctor") {
    items = [
      { to: "/doctor", icon: "🏥", label: "Home" },
      { to: "/hospitals", icon: "🛏️", label: "Hospitals" },
      { to: "/medicines", icon: "💊", label: "Medicines" },
      { to: "/notifications", icon: "🔔", label: "Alerts" },
    ];
  } else if (role === "admin") {
    items = [
      { to: "/admin", icon: "🏥", label: "Home" },
      { to: "/hospitals", icon: "🛏️", label: "Hospitals" },
      { to: "/doctors", icon: "👩‍⚕️", label: "Doctors" },
      { to: "/notifications", icon: "🔔", label: "Alerts" },
    ];
  } else {
    items = [
      { to: "/dashboard", icon: "🏠", label: "Home" },
      { to: "/doctors", icon: "👩‍⚕️", label: "Doctors" },
      { to: "/ambulance", icon: "🚑", label: "Ambulance" },
      { to: "/medicines", icon: "💊", label: "Medicines" },
      { to: "/status", icon: "📊", label: "My Status" },
    ];
  }
  return (
    <nav className="bottom-nav" aria-label="Bottom navigation">
      {items.map((it) => (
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
