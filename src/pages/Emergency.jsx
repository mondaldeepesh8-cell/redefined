import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import { emergencyService } from "../services";
import { Button, Card, SectionHeading } from "../components/common/UI.jsx";

const DEFAULT_LOCATION = { name: "Bankura", lat: 23.2325, lng: 87.0713 };

export default function Emergency() {
  const { toast, lowInternet } = useApp();
  const navigate = useNavigate();

  const [step, setStep] = useState("choose"); // choose | nearest | done
  const [helpType, setHelpType] = useState(null);
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [nearest, setNearest] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // try to get a real location, silently fall back to demo location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          setLocation({
            name: "Your location",
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          }),
        () => {},
        { timeout: 4000 }
      );
    }
  }, []);

  const choose = async (type) => {
    setHelpType(type);
    setError("");
    setStep("nearest");
    setRequesting(true);
    try {
      const data = await emergencyService.nearest();
      setNearest(data);
    } catch (e) {
      setError(e.message);
      setNearest(null);
    } finally {
      setRequesting(false);
    }
  };

  const sendRequest = async () => {
    if (!helpType) return;
    setRequesting(true);
    try {
      const data = await emergencyService.request(helpType, location);
      setResult(data);
      setStep("done");
      toast("Emergency request sent. Help is being arranged.", "success");
    } catch (e) {
      setError(e.message);
    } finally {
      setRequesting(false);
    }
  };

  const shareLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({ name: "Your location", lat: pos.coords.latitude, lng: pos.coords.longitude });
          toast("📍 Location shared.", "success");
        },
        () => toast("Could not get location — using saved location (Bankura).", "info"),
        { timeout: 5000 }
      );
    } else {
      toast("Using saved location (Bankura).", "info");
    }
  };

  return (
    <div className="emergency-screen">
      <SectionHeading
        title="🚨 Emergency Help"
        sub="Stay calm. We will find the nearest help for you."
      />

      {error && <div className="banner banner-danger">{error}</div>}

      {step === "choose" && (
        <>
          <h2 style={{ fontSize: 24 }}>What emergency help do you need?</h2>
          <div style={{ marginTop: 18 }}>
            <button className="emergency-opt" style={{ background: "#dc2626" }} onClick={() => choose("ambulance")}>
              <span className="eo-ico">🚑</span> Ambulance
            </button>
            <button className="emergency-opt" style={{ background: "#ea580c" }} onClick={() => choose("hospital")}>
              <span className="eo-ico">🏥</span> Emergency Hospital
            </button>
            <button className="emergency-opt" style={{ background: "#0e7490" }} onClick={() => choose("doctor")}>
              <span className="eo-ico">👩‍⚕️</span> Doctor
            </button>
            <button className="emergency-opt" style={{ background: "#16a34a" }} onClick={shareLocation}>
              <span className="eo-ico">📍</span> Share Location
            </button>
          </div>
          <p className="small muted" style={{ marginTop: 16 }}>
            Your location: <strong>{location.name}</strong> ({location.lat.toFixed(4)},{" "}
            {location.lng.toFixed(4)}) — {lowInternet ? "light mode" : "demo"}. In a real
            emergency, also call your local emergency number.
          </p>
        </>
      )}

      {step === "nearest" && (
        <>
          <h2 style={{ fontSize: 24 }}>Nearest Available Emergency Services</h2>
          {requesting && <div className="spinner" />}
          {nearest && (
            <div className="stack" style={{ textAlign: "left", maxWidth: 560, margin: "0 auto" }}>
              <Card title="🏥 Hospitals with emergency beds">
                {nearest.hospitals.length === 0 ? (
                  <p className="small muted">No emergency beds available nearby right now.</p>
                ) : (
                  nearest.hospitals.map((h) => (
                    <div key={h.id} className="row-between" style={{ padding: "10px 0", borderBottom: "1px dashed var(--rq-border)" }}>
                      <div>
                        <strong>{h.name}</strong>
                        <p className="small muted" style={{ margin: 0 }}>
                          {h.distanceKm} km · Emergency beds: {h.beds.emergency.available}
                        </p>
                      </div>
                      <a className="btn btn-sm btn-secondary" href={`https://www.openstreetmap.org/?mlat=${h.lat}&mlon=${h.lng}#map=15/${h.lat}/${h.lng}`} target="_blank" rel="noreferrer">
                        🧭 Directions
                      </a>
                    </div>
                  ))
                )}
              </Card>
              <Card title="🚑 Available ambulances">
                {nearest.ambulances.length === 0 ? (
                  <p className="small muted">No ambulance available right now — try again in a minute.</p>
                ) : (
                  nearest.ambulances.map((a) => (
                    <div key={a.id} className="row-between" style={{ padding: "10px 0", borderBottom: "1px dashed var(--rq-border)" }}>
                      <div>
                        <strong>{a.name}</strong>
                        <p className="small muted" style={{ margin: 0 }}>
                          {a.distanceKm} km · ETA ≈ {a.etaMinutes} min · {a.driver}
                        </p>
                      </div>
                      {a.phone && (
                        <a className="btn btn-sm btn-success" href={`tel:${a.phone.replace(/\s/g, "")}`}>
                          📞 Call
                        </a>
                      )}
                    </div>
                  ))
                )}
              </Card>

              {helpType === "ambulance" && (
                <Button size="lg" variant="danger" loading={requesting} onClick={sendRequest}>
                  🚨 Send Emergency Request
                </Button>
              )}
              {helpType !== "ambulance" && (
                <Button size="lg" variant="danger" loading={requesting} onClick={sendRequest}>
                  🚨 Request {helpType === "hospital" ? "Hospital" : "Doctor"} Help
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => setStep("choose")}>
                ← Back
              </Button>
            </div>
          )}
        </>
      )}

      {step === "done" && result && (
        <div className="stack" style={{ maxWidth: 560, margin: "0 auto", textAlign: "left" }}>
          <div className="banner banner-success">
            ✅ Emergency request received. Help is being arranged for{" "}
            {result.emergencyRequest.type}.
          </div>
          {result.booking && (
            <Card title="🚑 Ambulance assigned">
              <p className="small">
                <strong>{result.ambulance ? result.ambulance.name : "Ambulance"}</strong> is
                on the way — ETA ≈ {result.booking.etaMinutes} minutes.
              </p>
              <div className="form-actions">
                <Button size="sm" onClick={() => navigate("/ambulance")}>
                  Track ambulance
                </Button>
              </div>
            </Card>
          )}
          <p className="small muted">
            Please stay where you are and keep your location on. Demo mode — no real
            emergency service is contacted.
          </p>
          <Button variant="secondary" onClick={() => navigate("/status")}>
            View My Status
          </Button>
        </div>
      )}
    </div>
  );
}
