import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useApp } from "../context/AppContext.jsx";
import Logo from "../components/common/Logo.jsx";
import { Button } from "../components/common/UI.jsx";

const FEATURES = [
  { icon: "🛏️", title: "Available Hospital Beds", desc: "Check bed availability before you travel — general, ICU and emergency beds." },
  { icon: "👩‍⚕️", title: "Doctors for You", desc: "Find nearby doctors and specialists and book appointments in two taps." },
  { icon: "🚑", title: "Smart Ambulance", desc: "Book the nearest ambulance and watch the route and ETA as it reaches you." },
  { icon: "📹", title: "Video Consultation", desc: "Consult a doctor from home — no long travel, no waiting room." },
  { icon: "💊", title: "Medicine Reminders", desc: "Digital prescriptions with dose reminders and adherence tracking." },
  { icon: "🤖", title: "AI Health Assistant", desc: "Safe triage guidance in simple language, 24×7 — and it knows when to escalate." },
];

const HOW = [
  { problem: "A patient travels 30 km without knowing if a bed is available.", solution: "ResQRoute shows bed availability before travel.", impact: "Less unnecessary travel, less waiting." },
  { problem: "Finding a specialist in a rural block takes days.", solution: "Video consultations connect patients to specialists instantly.", impact: "Specialists reach rural patients, not the reverse." },
  { problem: "Ambulance response is delayed because help is unclear.", solution: "One-tap emergency with nearest ambulance, route and ETA.", impact: "Faster emergency response." },
  { problem: "Patients forget doses and miss follow-ups.", solution: "Digital prescriptions with medicine reminders and adherence tracking.", impact: "Better recovery and fewer repeat visits." },
];

const DEMO_ACCOUNTS = [
  { label: "Patient", email: "patient@resqroute.in", password: "patient123" },
  { label: "Doctor", email: "doctor@resqroute.in", password: "doctor123" },
  { label: "Hospital Admin", email: "admin@resqroute.in", password: "admin123" },
];

export default function Home() {
  const navigate = useNavigate();
  const { user, login } = useAuth();
  const { toast } = useApp();
  const [busy, setBusy] = useState("");

  const quickLogin = async (label, email, password) => {
    setBusy(label);
    try {
      const u = await login(email, password);
      toast(`Welcome, ${u.name.split(" ")[0]}!`, "success");
      navigate(u.role === "doctor" ? "/doctor" : u.role === "admin" ? "/admin" : "/dashboard");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="landing">
      {/* Hero */}
      <section className="hero">
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}>
          <Logo size={64} />
        </div>
        <h1>ResQRoute</h1>
        <p className="hero-tag">Healthcare, closer to you.</p>
        <p className="hero-desc">
          Before you travel, know where care is available. ResQRoute helps rural
          families find hospital beds, doctors and ambulances — and stay on track
          with digital prescriptions, medicine reminders and an AI health assistant.
        </p>
        <div className="hero-badges">
          <span className="badge badge-success">🛏️ Live bed availability</span>
          <span className="badge badge-info">📹 Rural video consultation</span>
          <span className="badge badge-warning">📡 Low Internet Mode</span>
          <span className="badge badge-danger">🚨 One-tap emergency</span>
        </div>
        <div className="hero-cta">
          {user ? (
            <Link className="btn btn-primary btn-lg" to={user.role === "doctor" ? "/doctor" : user.role === "admin" ? "/admin" : "/dashboard"}>
              Go to your dashboard →
            </Link>
          ) : (
            <>
              <Link className="btn btn-primary btn-lg" to="/login">
                Get Started
              </Link>
              <Link className="btn btn-secondary btn-lg" to="/register">
                Create Account
              </Link>
            </>
          )}
        </div>
        {!user && (
          <div className="demo-login">
            <span className="muted small" style={{ alignSelf: "center" }}>
              Quick demo login:
            </span>
            {DEMO_ACCOUNTS.map((a) => (
              <Button
                key={a.label}
                size="sm"
                variant="secondary"
                loading={busy === a.label}
                onClick={() => quickLogin(a.label, a.email, a.password)}
              >
                {a.label}
              </Button>
            ))}
          </div>
        )}
      </section>

      {/* Features */}
      <section className="landing-section">
        <h2>Everything a rural patient needs</h2>
        <p className="sec-sub">
          Designed for low bandwidth, large buttons, simple language and
          minimal internet — so every family can use it.
        </p>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div className="feature-tile" key={f.title}>
              <span className="ft-ico">{f.icon}</span>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How ResQRoute Helps */}
      <section className="landing-section" style={{ background: "#e9f7f2", borderRadius: 28 }}>
        <h2>How ResQRoute Helps</h2>
        <p className="sec-sub">Problem → Solution → Impact</p>
        <div className="how-grid">
          {HOW.map((h, i) => (
            <div className="how-card" key={i}>
              <span className="how-tag" style={{ color: "var(--rq-danger)" }}>
                ❌ Problem
              </span>
              <h4>{h.problem}</h4>
              <p>
                <span className="how-tag" style={{ color: "var(--rq-primary-600)", marginTop: 10 }}>
                  ✅ Solution
                </span>
                {h.solution}
              </p>
              <p>
                <span className="how-tag" style={{ color: "var(--rq-success)", marginTop: 10 }}>
                  🎯 Impact
                </span>
                {h.impact}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Rural focus */}
      <section className="landing-section">
        <h2>Made for low-internet, rural India</h2>
        <p className="sec-sub">
          ResQRoute works when the network is weak. Switch on Low Internet Mode
          to reduce data, queue uploads, and keep emergency help lightweight.
        </p>
        <div className="feature-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
          {[
            ["📶", "Low Internet Mode", "Images reduced, video becomes audio-first, uploads are queued and synced later."],
            ["🗣️", "Voice input & Hindi support", "Speak instead of typing — the AI understands simple Hindi and English."],
            ["🔊", "Large text & buttons", "Built for elderly users: high contrast, big touch targets, clear icons."],
            ["🧭", "Know before you travel", "Bed availability, doctors and ambulances shown before you leave home."],
          ].map(([ico, t, d]) => (
            <div className="feature-tile" key={t}>
              <span className="ft-ico">{ico}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="landing-footer">
        <strong>ResQRoute — Healthcare, closer to you.</strong>
        <p style={{ maxWidth: 720, margin: "10px auto 0" }}>
          Smart India Hackathon 2026 prototype. All hospitals, doctors,
          ambulances and availability shown are <strong>demo data</strong> and
          not verified live information. ResQRoute provides general health
          guidance only and is not a substitute for professional medical care.
          In an emergency, contact local emergency services immediately.
        </p>
      </footer>
    </div>
  );
}
