import React, { useEffect, useRef, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useApp } from "../context/AppContext.jsx";
import {
  hospitalService,
  ambulanceService,
  doctorService,
  statusService,
  recordService,
} from "../services";
import MapContainer from "../components/common/MapContainer.jsx";
import { Button, Card, SectionHeading, SkeletonCards } from "../components/common/UI.jsx";
import { formatDate, statusMeta, distanceKm, estimateEtaMinutes } from "../utils/format.js";

const FEATURES = [
  { to: "/hospitals", icon: "🛏️", title: "Available Hospital Beds", desc: "Check beds before you travel" },
  { to: "/doctors", icon: "👩‍⚕️", title: "Doctors for You", desc: "Find & book nearby doctors" },
  { to: "/ambulance", icon: "🚑", title: "Smart Ambulance", desc: "Book & track your ambulance" },
  { to: "/medicines", icon: "💊", title: "My Medicines", desc: "Reminders & adherence" },
  { to: "/consultation", icon: "📹", title: "Video Consultation", desc: "Consult from home" },
  { to: "/emergency", icon: "🚨", title: "Emergency", desc: "Get help right now", emergency: true },
];

function startVoice(onResult) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return false;
  const rec = new SR();
  rec.lang = "en-IN";
  rec.onresult = (e) => onResult(e.results[0][0].transcript);
  rec.start();
  return true;
}

export default function Dashboard() {
  const { user } = useAuth();
  const { toast, lowInternet, location, locationLoading, fetchCurrentLocation } = useApp();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [hospitals, setHospitals] = useState(null);
  const [ambulances, setAmbulances] = useState(null);
  const [doctors, setDoctors] = useState(null);
  const [status, setStatus] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      hospitalService.list(),
      ambulanceService.list().catch(() => []),
      doctorService.list().catch(() => []),
      statusService.get().catch(() => null),
    ])
      .then(([h, a, d, s]) => {
        if (cancelled) return;
        setHospitals(h || []);
        setAmbulances(a || []);
        setDoctors(d || []);
        setStatus(s);
      })
      .catch((e) => toast(e.message, "error"));
    return () => {
      cancelled = true;
    };
  }, [toast]);

  // Dynamically compute proximity from user's current GPS/selected coordinates
  const sortedHospitals = useMemo(() => {
    if (!hospitals || !location) return hospitals || [];
    return [...hospitals]
      .map((h) => ({
        ...h,
        dist: distanceKm(location.lat, location.lng, h.lat, h.lng),
      }))
      .sort((a, b) => a.dist - b.dist);
  }, [hospitals, location]);

  const nearestAmbulance = useMemo(() => {
    if (!ambulances || !ambulances.length || !location) return null;
    const sorted = [...ambulances]
      .map((a) => {
        const dist = distanceKm(location.lat, location.lng, a.lat || 23.235, a.lng || 87.075);
        return {
          ...a,
          dist,
          eta: estimateEtaMinutes(dist),
        };
      })
      .sort((a, b) => a.dist - b.dist);
    return sorted[0];
  }, [ambulances, location]);

  const nearestDoctor = useMemo(() => {
    if (!doctors || !doctors.length) return null;
    // Highlight first available specialist
    return doctors.find((d) => d.available) || doctors[0];
  }, [doctors]);

  const nearestHospital = sortedHospitals[0] || null;

  const askAI = () => {
    if (!query.trim()) {
      toast("Type or speak your health problem first.", "info");
      return;
    }
    navigate("/ai-assistant", { state: { query } });
  };

  const onVoice = () => {
    const ok = startVoice((text) => {
      setQuery(text);
      navigate("/ai-assistant", { state: { query: text } });
    });
    if (!ok) toast("Voice input is not supported in this browser.", "info");
  };

  const onPhoto = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    toast(lowInternet ? "Report queued — will upload when connected." : "Uploading report…", "info");
    try {
      await recordService.upload({ title: `Photo — ${file.name}`, type: "report" });
      toast("Report saved to your health records.", "success");
    } catch (err) {
      toast(err.message, "error");
    }
    e.target.value = "";
  };

  const firstName = user ? user.name.split(" ")[0] : "there";
  const userLocName = location?.name || (user && user.location ? user.location.name : "Bankura, West Bengal");

  return (
    <div>
      {/* Header with Upper Right Location Button */}
      <SectionHeading
        title={`Namaste, ${firstName} 🙏`}
        sub="Your health, closer to home."
        right={
          <button
            className={`location-fetch-btn ${locationLoading ? "loading" : ""}`}
            onClick={fetchCurrentLocation}
            title="Fetch your exact GPS location to update nearby healthcare recommendations"
            aria-label="Fetch current location"
          >
            {locationLoading ? "📡 Detecting Location…" : "📍 Detect Location"}
          </button>
        }
      />

      {/* Location Status Bar */}
      <div className="location-hero-bar">
        <div>
          <p className="loc-title">
            📍 Current Location: {userLocName}
          </p>
          <p className="loc-sub">
            {location?.isGPS
              ? "✅ Live GPS Active — Hospitals, ambulances & doctors sorted by nearest proximity."
              : "Tap 'Detect Location' to calibrate nearest beds and ambulances to your exact position."}
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          loading={locationLoading}
          onClick={fetchCurrentLocation}
        >
          🔄 Refresh Location
        </Button>
      </div>

      {/* AI / search box */}
      <div className="ai-search" style={{ marginBottom: 4 }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && askAI()}
          placeholder="Tell us your health problem… e.g. fever and cough since two days"
          aria-label="Describe your health problem"
        />
        <button className="icon-btn" onClick={onVoice} aria-label="Voice input" title="Speak your problem">
          🎤
        </button>
        <button className="icon-btn" onClick={() => fileRef.current && fileRef.current.click()} aria-label="Upload photo" title="Upload a report or photo">
          📷
        </button>
        <Button size="sm" onClick={askAI}>
          Ask AI Assistant
        </Button>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={onPhoto} />
      </div>
      <p className="small muted" style={{ margin: "4px 0 0" }}>
        🤖 ResQRoute AI Assistant gives safe health guidance & triage — not a diagnosis.
      </p>

      {/* Feature cards */}
      <div className="dash-cards">
        {FEATURES.map((f) => (
          <button
            key={f.title}
            className={`feature-card ${f.emergency ? "emergency-card" : ""}`}
            onClick={() => navigate(f.to)}
          >
            <span className="fc-ico">{f.icon}</span>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </button>
        ))}
      </div>

      {/* Location-Based Suggestions Widget */}
      <div style={{ marginTop: 20 }}>
        <h3 style={{ fontSize: 18, fontWeight: 800, margin: "0 0 4px", color: "var(--rq-text)" }}>
          🌟 Nearest Healthcare Near You ({userLocName.split(",")[0]})
        </h3>
        <p className="small muted" style={{ margin: "0 0 10px" }}>
          Suggested services dynamically calculated from your location
        </p>

        <div className="suggest-grid">
          {/* Closest Hospital */}
          {nearestHospital ? (
            <div className="suggest-card">
              <div>
                <div className="suggest-card-head">
                  <span style={{ fontSize: 22 }}>🏥</span>
                  <span className="suggest-badge">{nearestHospital.dist || nearestHospital.distanceKm} km away</span>
                </div>
                <strong style={{ fontSize: 16, display: "block", marginTop: 6 }}>
                  {nearestHospital.name}
                </strong>
                <p className="small muted" style={{ margin: "4px 0 0" }}>
                  {nearestHospital.type} · {nearestHospital.address}
                </p>
                <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                  <span className="badge badge-success" style={{ fontSize: 11 }}>
                    🛏️ {nearestHospital.beds?.general?.available || 0} General Beds
                  </span>
                  <span className="badge badge-warning" style={{ fontSize: 11 }}>
                    🚨 {nearestHospital.beds?.emergency?.available || 0} Emergency
                  </span>
                </div>
              </div>
              <Button size="sm" onClick={() => navigate("/hospitals")}>
                View Beds & Request
              </Button>
            </div>
          ) : (
            <SkeletonCards count={1} />
          )}

          {/* Nearest Ambulance */}
          {nearestAmbulance ? (
            <div className="suggest-card">
              <div>
                <div className="suggest-card-head">
                  <span style={{ fontSize: 22 }}>🚑</span>
                  <span className="suggest-badge" style={{ background: "#fee2e2", color: "#991b1b" }}>
                    ETA ~{nearestAmbulance.eta} min ({nearestAmbulance.dist} km)
                  </span>
                </div>
                <strong style={{ fontSize: 16, display: "block", marginTop: 6 }}>
                  {nearestAmbulance.name}
                </strong>
                <p className="small muted" style={{ margin: "4px 0 0" }}>
                  {nearestAmbulance.type} · Base: {nearestAmbulance.baseHospitalName || "Hospital"}
                </p>
                <p className="small" style={{ margin: "8px 0 0", color: "var(--rq-primary-600)", fontWeight: 700 }}>
                  📞 {nearestAmbulance.driverName || "Driver on duty"}: {nearestAmbulance.driverPhone}
                </p>
              </div>
              <Button size="sm" variant="danger" onClick={() => navigate("/ambulance")}>
                Book Ambulance Now
              </Button>
            </div>
          ) : (
            <SkeletonCards count={1} />
          )}

          {/* Nearest Doctor */}
          {nearestDoctor ? (
            <div className="suggest-card">
              <div>
                <div className="suggest-card-head">
                  <span style={{ fontSize: 22 }}>👩‍⚕️</span>
                  <span className="suggest-badge" style={{ background: "#e0f2fe", color: "#0369a1" }}>
                    {nearestDoctor.available ? "🟢 Available Today" : "🟡 Consultation"}
                  </span>
                </div>
                <strong style={{ fontSize: 16, display: "block", marginTop: 6 }}>
                  {nearestDoctor.name}
                </strong>
                <p className="small muted" style={{ margin: "4px 0 0" }}>
                  {nearestDoctor.specialization} · {nearestDoctor.hospitalName || "District Hospital"}
                </p>
                <p className="small muted" style={{ margin: "6px 0 0" }}>
                  🗣️ {nearestDoctor.languages?.join(", ") || "Bengali, Hindi, English"} · {nearestDoctor.experienceYears || 8} yrs exp
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => navigate("/doctors")}>
                Book Video / Audio Consult
              </Button>
            </div>
          ) : (
            <SkeletonCards count={1} />
          )}
        </div>
      </div>

      {/* Quick status strip */}
      {status && (
        <div className="grid" style={{ marginTop: 22, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
          {status.upcomingAppointment && (
            <Card title="📅 Next appointment" sub={`${status.upcomingAppointment.doctor ? status.upcomingAppointment.doctor.name : ""} · ${formatDate(status.upcomingAppointment.date)} at ${status.upcomingAppointment.time}`}>
              <Button size="sm" variant="secondary" onClick={() => navigate("/consultation")}>
                View consultation
              </Button>
            </Card>
          )}
          {status.ambulanceBooking && (
            <Card title="🚑 Ambulance" sub={`${status.ambulanceBooking.ambulance ? status.ambulanceBooking.ambulance.name : "Ambulance"} — ${statusMeta(status.ambulanceBooking.status).label}`}>
              <Button size="sm" variant="secondary" onClick={() => navigate("/ambulance")}>
                Track ambulance
              </Button>
            </Card>
          )}
          {status.adherence !== null && status.adherence !== undefined && (
            <Card title="💊 Medicine adherence">
              <div className="adherence-wrap">
                <div className="adherence-bar">
                  <div className="adherence-fill" style={{ width: `${status.adherence}%` }} />
                </div>
                <p className="small" style={{ marginTop: 6, fontWeight: 700 }}>
                  {status.adherence}% doses taken
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => navigate("/medicines")}>
                Open My Medicines
              </Button>
            </Card>
          )}
        </div>
      )}

      {/* Nearby healthcare services on Map */}
      <Card className="mini-map-card" style={{ marginTop: 20 }} title="Nearby Healthcare Services Map" sub={`Centered at your location (${userLocName})`}>
        {sortedHospitals.length > 0 ? (
          <>
            <MapContainer
              markers={sortedHospitals.slice(0, 7).map((h) => ({
                id: h.id,
                lat: h.lat,
                lng: h.lng,
                type: "hospital",
                label: `${h.name} (${h.dist} km)`,
                shortLabel: h.name.split(" ")[0],
                available: h.beds.emergency.available > 0 || h.beds.general.available > 0,
              }))}
              patient={{ lat: location?.lat || 23.2325, lng: location?.lng || 87.0713 }}
              simplified={lowInternet}
              height={280}
            />
            <div className="mini-list">
              {sortedHospitals.slice(0, 3).map((h) => (
                <div className="row-between" key={h.id} style={{ padding: "10px 0", borderBottom: "1px dashed var(--rq-border)" }}>
                  <div>
                    <strong>{h.name}</strong>
                    <p className="small muted" style={{ margin: 0 }}>
                      📍 {h.dist} km away · {h.beds.general.available} general beds · {h.beds.icu.available} ICU · {h.beds.emergency.available} emergency
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => navigate("/hospitals")}>
                    View Beds
                  </Button>
                </div>
              ))}
            </div>
            <p className="small muted" style={{ marginTop: 10 }}>
              ⚠️ Live distance calculated dynamically using your current GPS coordinates.
            </p>
          </>
        ) : (
          <SkeletonCards count={2} />
        )}
      </Card>
    </div>
  );
}

