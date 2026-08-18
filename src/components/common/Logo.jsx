import React from "react";

/**
 * ResQRoute — brand logo (SVG).
 * Location pin + medical cross + route = "care on the way to you".
 */
export default function Logo({ size = 38, withText = false, light = false }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
        <defs>
          <linearGradient id="rqlogo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#0e7490" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="11" fill="url(#rqlogo)" />
        <path
          d="M20 9c-4.4 0-8 3.6-8 8 0 6 8 14 8 14s8-8 8-14c0-4.4-3.6-8-8-8z"
          fill="#ffffff"
          opacity="0.22"
        />
        <circle cx="20" cy="17" r="3.2" fill="#ffffff" />
        <path d="M11 28h18" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
        <path d="M14 32h12" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
        <rect x="18.4" y="14" width="3.2" height="6" rx="1" fill="#0d9488" />
        <rect x="17" y="15.4" width="6" height="3.2" rx="1" fill="#0d9488" />
      </svg>
      {withText && (
        <span style={{ lineHeight: 1.15 }}>
          <strong
            style={{
              display: "block",
              fontSize: size * 0.55,
              color: light ? "#fff" : "#0f172a",
              letterSpacing: "-0.02em",
            }}
          >
            ResQRoute
          </strong>
          <span
            style={{
              display: "block",
              fontSize: size * 0.3,
              color: light ? "#b8e8e0" : "#0f766e",
              fontWeight: 700,
            }}
          >
            Healthcare, closer to you.
          </span>
        </span>
      )}
    </span>
  );
}
