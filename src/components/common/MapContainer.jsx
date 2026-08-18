import React, { useMemo } from "react";
import { cx } from "../../utils/format.js";

/**
 * ResQRoute — SVG mock map (works offline / low bandwidth).
 * A convincing stylised map with roads, a river, hospital markers,
 * ambulance icons and an animated suggested route. Structured so a real
 * Leaflet/OSM provider can replace it later without touching callers.
 *
 * Props:
 *  markers: [{ id, lat, lng, type: 'hospital'|'ambulance', label, status, available }]
 *  patient: { lat, lng } (optional)
 *  route: [{ lat, lng }] (optional — suggested route)
 *  simplified: boolean (low-internet mode: static, lighter)
 *  onMarkerClick: (marker) => void
 *  height: number
 */
export default function MapContainer({
  markers = [],
  patient = null,
  route = [],
  simplified = false,
  onMarkerClick,
  height = 320,
}) {
  const W = 800;
  const H = 500;

  const view = useMemo(() => {
    const points = [
      ...markers.map((m) => ({ lat: m.lat, lng: m.lng })),
      ...(route || []),
      ...(patient ? [{ lat: patient.lat, lng: patient.lng }] : []),
    ];
    if (!points.length) return { x: (lng) => W / 2, y: (lat) => H / 2 };
    let minLat = Math.min(...points.map((p) => p.lat));
    let maxLat = Math.max(...points.map((p) => p.lat));
    let minLng = Math.min(...points.map((p) => p.lng));
    let maxLng = Math.max(...points.map((p) => p.lng));
    const padLat = Math.max((maxLat - minLat) * 0.25, 0.02);
    const padLng = Math.max((maxLng - minLng) * 0.25, 0.02);
    minLat -= padLat; maxLat += padLat; minLng -= padLng; maxLng += padLng;
    const x = (lng) => ((lng - minLng) / (maxLng - minLng || 1)) * W;
    const y = (lat) => ((maxLat - lat) / (maxLat - minLat || 1)) * H;
    return { x, y };
  }, [markers, route, patient]);

  const routePoints = (route || []).map((p) => `${view.x(p.lng)},${view.y(p.lat)}`).join(" ");
  const patientPt = patient ? { x: view.x(patient.lng), y: view.y(patient.lat) } : null;

  return (
    <div
      className="map-container"
      role="img"
      aria-label="Map showing nearby healthcare services"
      style={{ position: "relative", height, borderRadius: 14, overflow: "hidden", border: "1px solid #dcefea", background: "#e9f7f2" }}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" style={{ width: "100%", height: "100%", display: "block" }}>
        {/* subtle grid */}
        <defs>
          <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M60 0H0V60" fill="none" stroke="#d3ece4" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="#e9f7f2" />
        <rect width={W} height={H} fill="url(#grid)" />

        {/* river */}
        <path
          d="M-20 120 C 160 90, 240 210, 400 180 S 680 120, 830 200"
          fill="none"
          stroke="#b7dcf5"
          strokeWidth="16"
          strokeLinecap="round"
          opacity="0.75"
        />
        {/* roads */}
        <path d="M0 300 C 200 260, 420 340, 820 260" fill="none" stroke="#ffffff" strokeWidth="14" />
        <path d="M0 300 C 200 260, 420 340, 820 260" fill="none" stroke="#e2e8f0" strokeWidth="1.5" strokeDasharray="8 8" />
        <path d="M260 0 C 280 180, 220 340, 300 520" fill="none" stroke="#ffffff" strokeWidth="11" />
        <path d="M560 0 C 520 180, 600 360, 570 520" fill="none" stroke="#ffffff" strokeWidth="9" />

        {/* suggested route */}
        {routePoints && (
          <g>
            <polyline
              points={routePoints}
              fill="none"
              stroke="#0d9488"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.35"
            />
            <polyline
              points={routePoints}
              fill="none"
              stroke="#0d9488"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="10 8"
              className={simplified ? "" : "route-anim"}
            />
          </g>
        )}

        {/* markers */}
        {markers.map((m) => {
          const x = view.x(m.lng);
          const y = view.y(m.lat);
          if (m.type === "ambulance") {
            const free = m.status === "available";
            return (
              <g
                key={m.id}
                transform={`translate(${x}, ${y})`}
                style={{ cursor: onMarkerClick ? "pointer" : "default" }}
                onClick={() => onMarkerClick && onMarkerClick(m)}
              >
                <rect x="-11" y="-8" width="22" height="15" rx="4" fill={free ? "#16a34a" : "#ea580c"} />
                <rect x="-3.5" y="-5" width="7" height="9" rx="1.5" fill="#fff" />
                <rect x="7" y="-3" width="8" height="6" rx="1.5" fill={free ? "#14532d" : "#7c2d12"} />
                <circle cx="0" cy="10" r="3" fill="#334155" />
              </g>
            );
          }
          // hospital
          const available = m.available !== false;
          return (
            <g
              key={m.id}
              transform={`translate(${x}, ${y})`}
              style={{ cursor: onMarkerClick ? "pointer" : "default" }}
              onClick={() => onMarkerClick && onMarkerClick(m)}
            >
              <path
                d="M0 -16 C -9 -16 -13 -8 -9 -2 L 9 -2 C 13 -8 9 -16 0 -16 Z"
                fill={available ? "#0d9488" : "#dc2626"}
              />
              <rect x="-4" y="-11" width="8" height="9" rx="2" fill="#fff" />
              <rect x="-1.6" y="-9.4" width="3.2" height="5.8" rx="1" fill={available ? "#0d9488" : "#dc2626"} />
              <rect x="-2.9" y="-8.1" width="5.8" height="3.2" rx="1" fill={available ? "#0d9488" : "#dc2626"} />
              <text y="6" textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
                {m.shortLabel || ""}
              </text>
            </g>
          );
        })}

        {/* patient pin */}
        {patientPt && (
          <g transform={`translate(${patientPt.x}, ${patientPt.y})`}>
            <circle r="14" fill="#0d9488" opacity="0.2" className={simplified ? "" : "pin-pulse"} />
            <circle r="8" fill="#0f766e" stroke="#fff" strokeWidth="3" />
            <circle r="3" fill="#fff" />
          </g>
        )}
      </svg>

      <style>{`
        .route-anim { animation: rq-dash 1.4s linear infinite; }
        @keyframes rq-dash { to { stroke-dashoffset: -36; } }
        .pin-pulse { animation: rq-pin 1.6s ease-out infinite; transform-origin: center; }
        @keyframes rq-pin { 0% { transform: scale(0.6); opacity: 0.8; } 100% { transform: scale(1.6); opacity: 0; } }
      `}</style>

      <div
        style={{
          position: "absolute",
          top: 8,
          left: 8,
          display: "flex",
          gap: 6,
          flexWrap: "wrap",
        }}
      >
        <span className="badge badge-neutral">📍 You</span>
        {markers.some((m) => m.type === "hospital") && (
          <span className="badge badge-neutral">🏥 Hospital</span>
        )}
        {markers.some((m) => m.type === "ambulance") && (
          <span className="badge badge-neutral">🚑 Ambulance</span>
        )}
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 8,
          right: 10,
          fontSize: 11.5,
          fontWeight: 700,
          color: "#5b6b76",
          background: "rgba(255,255,255,0.85)",
          borderRadius: 8,
          padding: "3px 9px",
        }}
      >
        {simplified ? "Map (light mode)" : "Demo map · simulated positions"}
      </div>
    </div>
  );
}
