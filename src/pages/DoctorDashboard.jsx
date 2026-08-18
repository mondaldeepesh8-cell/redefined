import React, { useEffect, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { doctorService } from "../services";
import { StatCard } from "../components/cards/Cards.jsx";
import { Button, Card, Field, Modal, SectionHeading, SkeletonCards, StatusBadge } from "../components/common/UI.jsx";
import { formatDate, formatDateTime, initials } from "../utils/format.js";

const EMPTY_ITEM = { name: "", dose: "", frequency: "", duration: "", instructions: "" };

export default function DoctorDashboard() {
  const { toast } = useApp();
  const [summary, setSummary] = useState(null);
  const [appointments, setAppointments] = useState(null);
  const [records, setRecords] = useState(null);
  const [activeConsult, setActiveConsult] = useState(null); // appointment being consulted
  const [consultId, setConsultId] = useState(null);
  const [form, setForm] = useState({
    diagnosis: "",
    advice: "",
    followUpDate: "",
    notes: "",
    items: [{ ...EMPTY_ITEM }],
  });
  const [sending, setSending] = useState(false);

  const loadAll = () => {
    Promise.all([doctorService.mySummary(), doctorService.myAppointments(), doctorService.records()])
      .then(([s, a, r]) => {
        setSummary(s);
        setAppointments(a.appointments);
        setRecords(r);
      })
      .catch((e) => toast(e.message, "error"));
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleAvailability = async () => {
    if (!summary) return;
    try {
      const d = await doctorService.updateAvailability(!summary.doctor.available);
      setSummary((s) => ({ ...s, doctor: d }));
      toast(`Availability: ${d.available ? "available" : "unavailable"}.`, "success");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const startConsult = async (appt) => {
    try {
      const c = await doctorService.startConsultation(appt.id, appt.mode || "video");
      setActiveConsult(appt);
      setConsultId(c.id);
      setForm({ diagnosis: "", advice: "", followUpDate: "", notes: "", items: [{ ...EMPTY_ITEM }] });
      toast("Consultation started. Complete the prescription below.", "success");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const updateItem = (idx, key, val) => {
    setForm((f) => {
      const items = f.items.map((it, i) => (i === idx ? { ...it, [key]: val } : it));
      return { ...f, items };
    });
  };

  const addItem = () => setForm((f) => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] }));
  const removeItem = (idx) =>
    setForm((f) => ({ ...f, items: f.items.length > 1 ? f.items.filter((_, i) => i !== idx) : f.items }));

  const issuePrescription = async () => {
    const valid = form.items.filter((it) => it.name && it.dose);
    if (!form.diagnosis.trim() || valid.length === 0) {
      toast("Please add a diagnosis and at least one medicine with a dose.", "error");
      return;
    }
    setSending(true);
    try {
      await doctorService.issuePrescription(consultId, {
        diagnosis: form.diagnosis,
        advice: form.advice,
        followUpDate: form.followUpDate || null,
        notes: form.notes,
        items: valid,
      });
      toast("Digital prescription issued. The patient has been notified.", "success");
      setActiveConsult(null);
      setConsultId(null);
      loadAll();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSending(false);
    }
  };

  if (!summary) return <SkeletonCards count={4} />;

  return (
    <div>
      <SectionHeading
        title={`Welcome, ${summary.doctor.name}`}
        sub={`${summary.doctor.specialization} · ${summary.doctor.hospital ? summary.doctor.hospital.name : ""}`}
        right={
          <Button size="sm" variant={summary.doctor.available ? "secondary" : "success"} onClick={toggleAvailability}>
            {summary.doctor.available ? "🟢 Available — tap to pause" : "⚪ Unavailable — tap to open"}
          </Button>
        }
      />

      <div className="admin-grid">
        <StatCard icon="📅" value={summary.todayAppointments} label="Today's appointments" />
        <StatCard icon="⏳" value={summary.pending} label="Pending" />
        <StatCard icon="✅" value={summary.confirmed} label="Confirmed" />
        <StatCard icon="👥" value={summary.totalPatients} label="Total patients" />
      </div>

      <h3 style={{ fontSize: 18, margin: "18px 0 10px" }}>Today's appointments</h3>
      {appointments && appointments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📅</div>
          <h3>No appointments yet.</h3>
          <p>New appointment requests will appear here.</p>
        </div>
      ) : (
        <div className="grid">
          {(appointments || []).map((a) => (
            <Card key={a.id} title={a.patient ? a.patient.name : "Patient"} sub={`${formatDate(a.date)} at ${a.time} · ${a.mode === "video" ? "🎥 Video" : "🎙️ Audio"}`}>
              {a.symptoms && <p className="small muted">Symptoms: {a.symptoms}</p>}
              <div className="row-between" style={{ marginTop: 8 }}>
                <StatusBadge status={a.status} />
                {(a.status === "confirmed" || a.status === "pending") && (
                  <Button size="sm" onClick={() => startConsult(a)}>
                    Start Consultation
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <h3 style={{ fontSize: 18, margin: "22px 0 10px" }}>Authorized patient records</h3>
      <Card>
        {records && records.length === 0 ? (
          <p className="small muted">Records appear here for patients you have consulted.</p>
        ) : (
          (records || []).map((r) => (
            <div className="record-row" key={r.id}>
              <span className="record-ico">📄</span>
              <div style={{ flex: 1 }}>
                <strong>{r.title}</strong>
                <p className="small muted" style={{ margin: 0 }}>
                  {r.patient ? r.patient.name : ""} · {formatDateTime(r.date)}
                </p>
              </div>
            </div>
          ))
        )}
      </Card>

      {/* Prescription modal */}
      <Modal open={!!activeConsult} onClose={() => setActiveConsult(null)} title="Consultation & Prescription" wide>
        {activeConsult && (
          <div>
            <p className="small muted">
              {activeConsult.patient ? activeConsult.patient.name : "Patient"} ·{" "}
              {formatDate(activeConsult.date)} at {activeConsult.time} ·{" "}
              {activeConsult.symptoms || "No symptoms noted"}
            </p>
            <Field label="Diagnosis / clinical impression">
              <textarea className="textarea" value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} placeholder="e.g. Viral fever / URTI" />
            </Field>

            <p className="small" style={{ fontWeight: 700, margin: "4px 0 8px" }}>
              Medicines prescribed
            </p>
            {form.items.map((it, idx) => (
              <div className="med-row" key={idx}>
                <input className="input" placeholder="Medicine name" value={it.name} onChange={(e) => updateItem(idx, "name", e.target.value)} />
                <input className="input" placeholder="Dose (e.g. 1 tablet)" value={it.dose} onChange={(e) => updateItem(idx, "dose", e.target.value)} />
                <input className="input" placeholder="Frequency (e.g. Twice daily)" value={it.frequency} onChange={(e) => updateItem(idx, "frequency", e.target.value)} />
                <div style={{ display: "flex", gap: 6 }}>
                  <input className="input" placeholder="Duration" value={it.duration} onChange={(e) => updateItem(idx, "duration", e.target.value)} />
                  <button className="stepper-btn" onClick={() => removeItem(idx)} aria-label="Remove medicine">
                    −
                  </button>
                </div>
                <input className="input" placeholder="Instructions (optional)" value={it.instructions} onChange={(e) => updateItem(idx, "instructions", e.target.value)} />
              </div>
            ))}
            <Button size="sm" variant="secondary" onClick={addItem}>
              + Add medicine
            </Button>

            <Field label="Advice to patient" style={{ marginTop: 12 }}>
              <textarea className="textarea" value={form.advice} onChange={(e) => setForm({ ...form, advice: e.target.value })} placeholder="e.g. Plenty of fluids, rest…" />
            </Field>
            <Field label="Follow-up date (optional)">
              <input className="input" type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
            </Field>
            <Field label="Notes (only for you / the record)">
              <input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>

            <div className="form-actions">
              <Button variant="secondary" onClick={() => setActiveConsult(null)}>
                Cancel
              </Button>
              <Button loading={sending} onClick={issuePrescription}>
                🧾 Issue Digital Prescription
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
