// ResQRoute — platform preview gateway.
// The full product lives in frontend/ (React + Vite) and backend/ (Node + Express).
// Run `npm run build && npm start` from the project root to serve the full app.

export default function Home() {
  return (
    <main className="gw-page">
      <header className="gw-topbar">
        <div className="gw-brand">
          <span className="gw-logo" aria-hidden="true">
            <svg viewBox="0 0 40 40" width="38" height="38">
              <defs>
                <linearGradient id="gwg" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#0d9488" />
                  <stop offset="100%" stopColor="#0e7490" />
                </linearGradient>
              </defs>
              <rect width="40" height="40" rx="11" fill="url(#gwg)" />
              <path
                d="M20 9c-4.4 0-8 3.6-8 8 0 6 8 14 8 14s8-8 8-14c0-4.4-3.6-8-8-8z"
                fill="#ffffff"
                opacity="0.22"
              />
              <circle cx="20" cy="17" r="3.2" fill="#ffffff" />
              <path
                d="M11 28h18"
                stroke="#ffffff"
                strokeWidth="2.4"
                strokeLinecap="round"
                opacity="0.85"
              />
              <path
                d="M14 32h12"
                stroke="#ffffff"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.55"
              />
              <rect x="18.4" y="14" width="3.2" height="6" rx="1" fill="#0d9488" />
              <rect x="17" y="15.4" width="6" height="3.2" rx="1" fill="#0d9488" />
            </svg>
          </span>
          <div>
            <h1 className="gw-name">ResQRoute</h1>
            <p className="gw-tagline">Healthcare, closer to you.</p>
          </div>
        </div>
        <a className="gw-btn" href="http://localhost:5000">
          Open Full App →
        </a>
      </header>

      <section className="gw-hero">
        <div className="gw-hero-copy">
          <span className="gw-pill">Smart India Hackathon 2026 · Prototype</span>
          <h2>
            Before you travel,
            <br />
            know where care is available.
          </h2>
          <p>
            ResQRoute helps rural patients find hospital beds, doctors and
            ambulances before travelling — with video consultation, digital
            prescriptions, medicine reminders and an AI health assistant.
          </p>
          <div className="gw-actions">
            <a className="gw-btn gw-btn-primary" href="http://localhost:5000">
              Launch ResQRoute
            </a>
            <a className="gw-btn gw-btn-ghost" href="#features">
              Explore Features
            </a>
          </div>
        </div>
        <div className="gw-hero-art" aria-hidden="true">
          <div className="gw-art-card">
            <div className="gw-art-top">
              <span className="gw-art-dot" />
              <span>ResQRoute AI Assistant</span>
            </div>
            <p className="gw-art-msg">
              &quot;I have fever and cough for two days.&quot;
            </p>
            <p className="gw-art-reply">
              Based on your symptoms, a general physician would be a good next
              step. City Care Hospital is 3.2 km away with 12 beds available.
            </p>
          </div>
        </div>
      </section>

      <section className="gw-demo" id="demo">
        <h3>Demo Accounts</h3>
        <div className="gw-grid3">
          <div className="gw-card">
            <strong>Patient</strong>
            <code>patient@resqroute.in</code>
            <code>patient123</code>
          </div>
          <div className="gw-card">
            <strong>Doctor</strong>
            <code>doctor@resqroute.in</code>
            <code>doctor123</code>
          </div>
          <div className="gw-card">
            <strong>Hospital Admin</strong>
            <code>admin@resqroute.in</code>
            <code>admin123</code>
          </div>
        </div>
      </section>

      <section className="gw-features" id="features">
        <h3>Built for rural India</h3>
        <div className="gw-grid3">
          {[
            ["🛏️", "Available Hospital Beds", "Check bed availability before you travel."],
            ["👩‍⚕️", "Doctors for You", "Find and book nearby doctors & specialists."],
            ["🚑", "Smart Ambulance", "Book an ambulance and track the route & ETA."],
            ["💊", "Medicine Reminders", "Digital prescriptions with adherence tracking."],
            ["📹", "Video Consultation", "Consult specialists without travelling."],
            ["🤖", "AI Health Assistant", "Triage guidance, 24×7, in simple language."],
          ].map(([icon, title, desc]) => (
            <div className="gw-card gw-feature" key={title}>
              <span className="gw-feature-icon">{icon}</span>
              <strong>{title}</strong>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="gw-footer">
        <p>
          ResQRoute · Healthcare, closer to you. — Hackathon prototype using
          demo data. Not a substitute for professional medical care. In an
          emergency, contact local emergency services immediately.
        </p>
      </footer>
    </main>
  );
}
