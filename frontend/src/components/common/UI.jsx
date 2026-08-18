import React from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { cx, statusMeta } from "../../utils/format.js";

/* ------------------------------------------------------------ Button */
export function Button({
  children,
  variant = "primary",
  size,
  block,
  loading,
  className,
  ...rest
}) {
  return (
    <button
      className={cx(
        "btn",
        variant !== "primary" && `btn-${variant}`,
        size && `btn-${size}`,
        block && "btn-block",
        className
      )}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading && <span className="spinner" style={{ width: 16, height: 16, margin: 0, borderWidth: 2 }} />}
      {children}
    </button>
  );
}

/* ------------------------------------------------------------ Card */
export function Card({ children, className, title, sub, pad = true }) {
  return (
    <div className={cx("card", !pad && "card-pad-sm", className)}>
      {title && <h3 className="card-title">{title}</h3>}
      {sub && <p className="card-sub">{sub}</p>}
      {children}
    </div>
  );
}

/* ------------------------------------------------------------ StatusBadge */
export function StatusBadge({ status, dot = true }) {
  const meta = statusMeta(status);
  return (
    <span className={cx("badge", `badge-${meta.tone}`)}>
      {dot && <span className={cx("status-dot", meta.tone)} />}
      {meta.label}
    </span>
  );
}

/* ------------------------------------------------------------ Modal */
export function Modal({ open, onClose, title, children, wide }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div
        className={cx("modal", wide && "modal-wide")}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h3 className="modal-title">{title}</h3>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Spinner / Skeleton / Empty */
export function Spinner({ label }) {
  return (
    <div style={{ textAlign: "center" }}>
      <div className="spinner" role="status" aria-label={label || "Loading"} />
      {label && <p className="muted small">{label}</p>}
    </div>
  );
}

export function SkeletonCards({ count = 3 }) {
  return (
    <div className="loading-wrap">
      {Array.from({ length: count }).map((_, i) => (
        <div className="skeleton" key={i} />
      ))}
    </div>
  );
}

export function EmptyState({ icon = "📭", title, message, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{message}</p>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------ SearchBar */
export function SearchBar({ value, onChange, onSearch, placeholder, big }) {
  return (
    <div className={cx("ai-search", big && "ai-search-big")}>
      <span aria-hidden="true">🔍</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && onSearch && onSearch()}
        placeholder={placeholder || "Search…"}
        aria-label={placeholder || "Search"}
      />
      {onSearch && (
        <button className="icon-btn" onClick={onSearch} aria-label="Search">
          →
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ Field */
export function Field({ label, error, hint, children }) {
  return (
    <div className="field">
      {label && <label>{label}</label>}
      {children}
      {hint && <span className="muted small">{hint}</span>}
      {error && <span className="error-text">{error}</span>}
    </div>
  );
}

/* ------------------------------------------------------------ SectionHeading */
export function SectionHeading({ title, sub, right }) {
  return (
    <div className="page-head">
      <div>
        <h2 className="page-title">{title}</h2>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

/* ------------------------------------------------------------ EmergencyButton (floating) */
export function EmergencyButton() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <Link
      to="/emergency"
      className="btn btn-emergency"
      style={{
        position: "fixed",
        right: 16,
        bottom: "calc(var(--rq-bottomnav-h) + 16px)",
        zIndex: 55,
        minHeight: 54,
        padding: "12px 22px",
      }}
      aria-label="Emergency help"
    >
      🚨 EMERGENCY
    </Link>
  );
}

/* ------------------------------------------------------------ Toasts */
export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="toast-wrap" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={cx("toast", t.type === "success" && "toast-success", t.type === "error" && "toast-error")}>
          {t.message}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ LowInternetBanner */
export function LowInternetBanner() {
  const { lowInternet, online, setLowInternet } = useApp();
  if (!online) {
    return (
      <div className="banner banner-danger" role="alert">
        <span>📡</span>
        <div style={{ flex: 1 }}>
          <strong>You are offline.</strong> Don't worry — ResQRoute will queue your requests and
          sync them when your connection returns.
        </div>
      </div>
    );
  }
  if (lowInternet) {
    return (
      <div className="banner banner-warning" role="status">
        <span>🪫</span>
        <div style={{ flex: 1 }}>
          <strong>Low Internet Mode Active.</strong> Images are reduced, video calls switch to
          audio-first, and uploads are queued.
        </div>
        <button className="btn btn-sm btn-secondary" onClick={() => setLowInternet(false)}>
          Turn off
        </button>
      </div>
    );
  }
  return null;
}
