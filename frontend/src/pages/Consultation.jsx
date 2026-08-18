import React, { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { appointmentService, consultationService, recordService } from "../services";
import { Button, Card, EmptyState, SectionHeading, SkeletonCards, StatusBadge } from "../components/common/UI.jsx";
import { formatDate, formatDateTime, initials } from "../utils/format.js";

function ConsultationRoom({ consultation, onEnd }) {
  const { toast, lowInternet } = useApp();
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(!lowInternet);
  const fileRef = useRef(null);

  const upload = async (title, type) => {
    try {
      await recordService.upload({ title, type });
      toast("Uploaded to your health records.", "success");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const doctor = consultation.doctor || {};
  const patientName = "Patient";

  return (
    <div className="consult-room">
      <div className="video-stage">
        <span className="badge badge-success vs-badge">● Live (demo call)</span>
        <span className="avatar avatar-lg" style={{ width: 96, height: 96, fontSize: 38, background: "rgba(255,255,255,0.18)", color: "#fff" }}>
          {initials(doctor.name)}
        </span>
        <strong style={{ fontSize: 19 }}>{doctor.name}</strong>
        <span className="small" style={{ opacity: 0.85 }}>
          {doctor.specialization} {lowInternet ? "· Audio-first mode (Low Internet)" : ""}
        </span>
        {!camOn && (
          <span className="badge badge-neutral" style={{ marginTop: 4 }}>
            📷 Camera off — {lowInternet ? "audio only recommended" : "you can turn it on"}
          </span>
        )}
      </div>

      <div className="room-controls">
        <button className={micOn ? "ctrl-btn" : "ctrl-btn red"} onClick={() => setMicOn(!micOn)} aria-label="Toggle microphone" title={micOn ? "Mute" : "Unmute"}>
          {micOn ? "🎙️" : "🔇"}
        </button>
        <button className={camOn ? "ctrl-btn" : "ctrl-btn red"} onClick={() => setCamOn(!camOn)} aria-label="Toggle camera" title={camOn ? "Camera off" : "Camera on"}>
          {camOn ? "📷" : "🚫"}
        </button>
        <button className="ctrl-btn red" onClick={onEnd} aria-label="End call" title="End consultation">
          📞
        </button>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        <Card title="Consultation details">
          <p className="small muted">Started {formatDateTime(consultation.date)}</p>
          <p className="small">Patient: {patientName}</p>
          <p className="small">Mode: {consultation.mode === "video" ? "🎥 Video" : "🎙️ Audio"}</p>
          <p className="small">Symptoms: {consultation.symptoms || "Not provided"}</p>
          <p className="small muted">
            Previous records are available to the doctor in the patient's health records.
          </p>
        </Card>
        <Card title="During the call">
          <p className="small">
            The doctor will give a diagnosis and a digital prescription, which will appear in
            <strong> My Medicines</strong> automatically.
          </p>
          <div className="form-actions">
            <Button size="sm" variant="secondary" onClick={() => fileRef.current && fileRef.current.click()}>
              📄 Share Report
            </Button>
            <Button size="sm" variant="secondary" onClick={() => upload("Prescription photo", "prescription")}>
              🧾 Upload Prescription
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.pdf"
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files && e.target.files[0];
                if (f) upload(`Report — ${f.name}`, "report");
                e.target.value = "";
              }}
            />
          </div>
        </Card>
      </div>

      {lowInternet && (
        <div className="banner banner-warning">
          🪫 Low Internet Mode: video is reduced to save data — audio consultation continues normally.
        </div>
      )}
    </div>
  );
}

export default function Consultation() {
  const { toast } = useApp();
  const [appointments, setAppointments] = useState(null);
  const [consultations, setConsultations] = useState(null);
  const [active, setActive] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([appointmentService.list(), consultationService.list()])
      .then(([a, c]) => {
        if (cancelled) return;
        setAppointments(a);
        setConsultations(c);
        const inProgress = c.find((x) => x.status === "in-progress");
        if (inProgress) setActive(inProgress);
      })
      .catch((e) => toast(e.message, "error"));
    return () => {
      cancelled = true;
    };
  }, [toast]);

  const cancel = async (id) => {
    try {
      await appointmentService.cancel(id);
      toast("Appointment cancelled.", "success");
      setAppointments(await appointmentService.list());
    } catch (e) {
      toast(e.message, "error");
    }
  };

  if (active) {
    return (
      <div>
        <SectionHeading
          title="Consultation in progress"
          sub="Demo call — connect with your doctor"
          right={<StatusBadge status="in-progress" />}
        />
        <ConsultationRoom consultation={active} onEnd={() => setActive(null)} />
      </div>
    );
  }

  return (
    <div>
      <SectionHeading
        title="Video Consultation"
        sub="Consult doctors from home — no travel needed"
      />

      {consultations === null || appointments === null ? (
        <SkeletonCards count={2} />
      ) : (
        <>
          {/* Upcoming appointments */}
          <h3 style={{ fontSize: 18, margin: "10px 0" }}>Your appointments</h3>
          {appointments.filter((a) => a.status !== "cancelled" && a.status !== "completed").length === 0 ? (
            <EmptyState
              icon="📅"
              title="No upcoming appointments."
              message="Book a doctor consultation from the Doctors page."
            />
          ) : (
            <div className="grid">
              {appointments
                .filter((a) => a.status !== "cancelled" && a.status !== "completed")
                .map((a) => (
                  <Card key={a.id} title={a.doctor ? a.doctor.name : "Doctor"} sub={a.doctor ? a.doctor.specialization : ""}>
                    <p className="small">
                      📅 {formatDate(a.date)} at {a.time} · {a.mode === "video" ? "🎥 Video" : "🎙️ Audio"}
                    </p>
                    {a.symptoms && <p className="small muted">Symptoms: {a.symptoms}</p>}
                    <div className="row-between" style={{ marginTop: 8 }}>
                      <StatusBadge status={a.status} />
                      <Button size="sm" variant="danger" onClick={() => cancel(a.id)}>
                        Cancel
                      </Button>
                    </div>
                  </Card>
                ))}
            </div>
          )}

          {/* Past consultations */}
          <h3 style={{ fontSize: 18, margin: "22px 0 10px" }}>Past consultations</h3>
          {consultations.length === 0 ? (
            <EmptyState icon="📹" title="No consultations yet." message="Book your first video consultation to get started." />
          ) : (
            <div className="stack">
              {consultations.map((c) => (
                <Card key={c.id} title={c.doctor ? c.doctor.name : "Doctor"} sub={`${formatDateTime(c.date)} · ${c.mode === "video" ? "🎥 Video" : "🎙️ Audio"}`}>
                  <div className="row-between">
                    <StatusBadge status={c.status} />
                    {c.status === "completed" && c.diagnosis && (
                      <span className="badge badge-info">🧾 Prescription in My Medicines</span>
                    )}
                  </div>
                  {c.diagnosis && (
                    <p className="small" style={{ marginTop: 8 }}>
                      <strong>Diagnosis:</strong> {c.diagnosis}
                    </p>
                  )}
                  {c.advice && <p className="small muted">Advice: {c.advice}</p>}
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
