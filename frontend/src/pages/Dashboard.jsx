import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useApp } from "../context/AppContext.jsx";
import { hospitalService, statusService, recordService } from "../services";
import MapContainer from "../components/common/MapContainer.jsx";
import { Button, Card, SectionHeading, SkeletonCards, StatusBadge } from "../components/common/UI.jsx";
import { formatDate, statusMeta } from "../utils/format.js";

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
  const { toast, lowInternet } = useApp();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [hospitals, setHospitals] = useState(null);
  const [status, setStatus] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([hospitalService.list(), statusService.get()])
      .then(([h, s]) => {
        if (cancelled) return;
        setHospitals(h);
        setStatus(s);
      })
      .catch((e) => toast(e.message, "error"));
    return () => {
      cancelled = true;
    };
  }, [toast]);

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
  const locationName = user && user.location ? user.location.name : "Bankura";

  return (
    <div>
      <SectionHeading
        title={`Namaste, ${firstName} 🙏`}
        sub="Your health, closer to home."
        right={<StatusBadge status="open" />}
      />
      <p className="dash-loc">📍 {locationName}, West Bengal</p>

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

      {/* Quick status strip */}
      {status && (
        <div className="grid" style={{ marginTop: 18, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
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

      {/* Nearby healthcare services */}
      <Card className="mini-map-card" title="Nearby Healthcare Services" sub="Demo map — simulated positions">
        {hospitals ? (
          <>
            <MapContainer
              markers={hospitals.slice(0, 7).map((h) => ({
                id: h.id,
                lat: h.lat,
                lng: h.lng,
                type: "hospital",
                label: h.name,
                shortLabel: h.name.split(" ")[0],
                available: h.beds.emergency.available > 0 || h.beds.general.available > 0,
              }))}
              patient={{ lat: 23.2325, lng: 87.0713 }}
              simplified={lowInternet}
              height={280}
            />
            <div className="mini-list">
              {hospitals.slice(0, 3).map((h) => (
                <div className="row-between" key={h.id} style={{ padding: "8px 0", borderBottom: "1px dashed var(--rq-border)" }}>
                  <div>
                    <strong>{h.name}</strong>
                    <p className="small muted" style={{ margin: 0 }}>
                      {h.distanceKm} km · {h.beds.general.available} general · {h.beds.icu.available} ICU · {h.beds.emergency.available} emergency
                    </p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => navigate("/hospitals")}>
                    View
                  </Button>
                </div>
              ))}
            </div>
            <p className="small muted" style={{ marginTop: 10 }}>
              ⚠️ Demo data — availability is simulated for the hackathon, not live hospital data.
            </p>
          </>
        ) : (
          <SkeletonCards count={2} />
        )}
      </Card>
    </div>
  );
}
