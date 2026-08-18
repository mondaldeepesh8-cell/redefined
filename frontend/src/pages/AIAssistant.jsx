import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import { aiService } from "../services";
import { Button, SectionHeading } from "../components/common/UI.jsx";
import { cx } from "../utils/format.js";

const QUICK_QUESTIONS = [
  "I have fever and cough for two days",
  "My knee has been painful for a week",
  "My child has a rash on the arms",
  "I feel chest pain while working",
  "I have loose motion and vomiting",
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

export default function AIAssistant() {
  const { toast, lowInternet } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const initialQuery = (location.state && location.state.query) || "";

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [session, setSession] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (initialQuery) {
      send(initialQuery);
      setInput("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const send = async (text) => {
    const clean = (text || "").trim();
    if (!clean || typing) return;
    setMessages((m) => [...m, { role: "user", content: clean }]);
    setInput("");
    setTyping(true);
    try {
      const data = await aiService.chat(clean);
      setMessages((m) => [...m, { role: "bot", ...data }]);
      setSession(data);
    } catch (e) {
      setMessages((m) => [...m, { role: "bot", content: e.message }]);
    } finally {
      setTyping(false);
    }
  };

  const onVoice = () => {
    const ok = startVoice((text) => {
      setInput(text);
      send(text);
    });
    if (!ok) toast("Voice input is not supported in this browser.", "info");
  };

  return (
    <div className="chat-shell">
      <SectionHeading
        title="ResQRoute AI Assistant"
        sub="Health guidance & triage — not a diagnosis"
        right={<span className="badge badge-info">Safe triage</span>}
      />

      <div className="chat-messages" aria-live="polite">
        <div className="chat-bubble bot">
          Namaste 🙏 I am the <strong>ResQRoute AI Assistant</strong> — a health
          guidance and triage assistant. Tell me what you're feeling, and I'll
          help you understand your symptoms, suggest the right kind of doctor,
          and point you to nearby care.
          {"\n\n"}⚠️ I cannot diagnose or prescribe medicines. A qualified
          doctor always makes treatment decisions.
        </div>
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="chat-bubble user">
              {m.content}
            </div>
          ) : (
            <div key={i} className="chat-bubble bot">
              {m.content}
              {m.emergency && (
                <div className="banner banner-danger ai-alert" style={{ marginTop: 10 }}>
                  <strong>Seek Emergency Medical Care</strong>
                  <br />
                  <Button
                    size="sm"
                    variant="danger"
                    style={{ marginTop: 8 }}
                    onClick={() => navigate("/emergency")}
                  >
                    🚨 Go to Emergency
                  </Button>
                </div>
              )}
              {m.specialist && (
                <div className="card" style={{ marginTop: 10, padding: 12 }}>
                  <p className="small" style={{ margin: 0 }}>
                    Based on your symptoms, a <strong>{m.specialist}</strong> doctor
                    would be a good next step.
                  </p>
                  {m.suggestedDoctor && (
                    <p className="small" style={{ margin: "6px 0 0" }}>
                      👩‍⚕️ {m.suggestedDoctor.name} ({m.specialist}) ·{" "}
                      {m.suggestedDoctor.distanceKm} km away ·{" "}
                      {m.suggestedDoctor.available ? "Available now" : "Check availability"}
                    </p>
                  )}
                  <div className="form-actions" style={{ marginTop: 10 }}>
                    <Button size="sm" onClick={() => navigate("/doctors")}>
                      Book Consultation
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => navigate("/hospitals")}>
                      Find Hospital
                    </Button>
                  </div>
                </div>
              )}
              {m.actions && m.actions.includes("Book Ambulance") && (
                <Button
                  size="sm"
                  variant="danger"
                  style={{ marginTop: 10 }}
                  onClick={() => navigate("/ambulance")}
                >
                  🚑 Book Ambulance
                </Button>
              )}
            </div>
          )
        )}
        {typing && (
          <div className="chat-bubble bot">
            <span className="chat-typing" aria-label="Assistant is typing">
              <span />
              <span />
              <span />
            </span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="chat-quick">
        {QUICK_QUESTIONS.map((qq) => (
          <button key={qq} className="chip" onClick={() => send(qq)} disabled={typing}>
            {qq}
          </button>
        ))}
      </div>

      <div className="chat-input-wrap">
        <button className="icon-btn" onClick={onVoice} aria-label="Voice input" title="Speak your problem">
          🎤
        </button>
        <input
          className="input"
          style={{ flex: 1, minHeight: 50 }}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send(input)}
          placeholder="Describe your health problem…"
          aria-label="Type your health problem"
        />
        <Button loading={typing} onClick={() => send(input)}>
          Send
        </Button>
      </div>

      {lowInternet && (
        <p className="small muted" style={{ marginTop: 8 }}>
          🪫 Low Internet Mode active — the assistant uses lightweight text responses.
        </p>
      )}
    </div>
  );
}
