import React, { useEffect, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { appointmentService, doctorService } from "../services";
import { DoctorCard } from "../components/cards/Cards.jsx";
import { Button, EmptyState, Field, Modal, SearchBar, SectionHeading, SkeletonCards } from "../components/common/UI.jsx";
import { cx, formatDate } from "../utils/format.js";

const SPECIALIZATIONS = [
  "General Physician", "General Medicine", "Pediatrics", "Cardiology",
  "Dermatology", "Gynecology", "Orthopedics",
];

const TIME_SLOTS = ["9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM"];

export default function Doctors() {
  const { toast } = useApp();
  const [doctors, setDoctors] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [videoOnly, setVideoOnly] = useState(false);
  const [spec, setSpec] = useState("all");
  const [nearMe, setNearMe] = useState(false);
  const [profile, setProfile] = useState(null);
  const [booking, setBooking] = useState(null);
  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    time: "11:00 AM",
    mode: "video",
    symptoms: "",
  });
  const [sending, setSending] = useState(false);

  const load = () => {
    setDoctors(null);
    setError("");
    doctorService
      .list({
        q,
        available: availableOnly ? "true" : "",
        video: videoOnly ? "true" : "",
        specialization: spec,
      })
      .then((list) => {
        if (nearMe) list = [...list].sort((a, b) => a.distanceKm - b.distanceKm);
        setDoctors(list);
      })
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableOnly, videoOnly, spec, nearMe]);

  const openBooking = (doctor, mode) => {
    setBooking(doctor);
    setForm((f) => ({ ...f, mode, symptoms: "" }));
  };

  const submitBooking = async () => {
    if (!booking) return;
    setSending(true);
    try {
      await appointmentService.create({
        doctorId: booking.id,
        date: form.date,
        time: form.time,
        mode: form.mode,
        symptoms: form.symptoms,
      });
      toast(`Appointment requested with ${booking.name}.`, "success");
      setBooking(null);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <SectionHeading
        title="Doctors for You"
        sub="Find nearby doctors and specialists — demo data"
        right={<span className="badge badge-warning">⚠️ Demo Data</span>}
      />

      <div className="stack" style={{ gap: 10 }}>
        <SearchBar value={q} onChange={setQ} onSearch={load} placeholder="Search doctor or specialization…" />
        <div className="chip-row">
          <button className={cx("chip", availableOnly && "chip-active")} onClick={() => setAvailableOnly(!availableOnly)}>
            ✅ Available Now
          </button>
          <button className={cx("chip", videoOnly && "chip-active")} onClick={() => setVideoOnly(!videoOnly)}>
            🎥 Video Consultation
          </button>
          <button className={cx("chip", nearMe && "chip-active")} onClick={() => setNearMe(!nearMe)}>
            📍 Near Me
          </button>
        </div>
        <div className="chip-row">
          <select className="select" style={{ width: "auto", minHeight: 40 }} value={spec} onChange={(e) => setSpec(e.target.value)} aria-label="Filter by specialization">
            <option value="all">All Specialists</option>
            {SPECIALIZATIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="banner banner-danger" style={{ marginTop: 12 }}>{error}</div>}

      {doctors ? (
        doctors.length === 0 ? (
          <EmptyState
            icon="👩‍⚕️"
            title="No doctors found nearby."
            message="Try expanding your search area or removing filters."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setQ("");
                  setAvailableOnly(false);
                  setVideoOnly(false);
                  setSpec("all");
                  setNearMe(false);
                  load();
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="grid" style={{ marginTop: 14 }}>
            {doctors.map((d) => (
              <DoctorCard
                key={d.id}
                doctor={d}
                onBook={() => openBooking(d, d.consultationTypes[0] === "video" ? "video" : "audio")}
                onVideo={() => openBooking(d, "video")}
                onProfile={() => setProfile(d)}
              />
            ))}
          </div>
        )
      ) : (
        <SkeletonCards count={4} />
      )}

      {/* Profile modal */}
      <Modal open={!!profile} onClose={() => setProfile(null)} title={profile ? profile.name : ""}>
        {profile && (
          <div className="stack">
            <p className="muted">
              {profile.specialization} · {profile.experienceYears} years experience
            </p>
            <p>
              🏥 {profile.hospital ? profile.hospital.name : "—"} · 📍 {profile.distanceKm} km away
            </p>
            <p className="small">{profile.bio}</p>
            <p className="small">
              <strong>Languages:</strong> {profile.languages.join(", ")}
            </p>
            <p className="small">
              <strong>Schedule:</strong> {profile.schedule}
            </p>
            <p className="small">
              <strong>Consultation fee:</strong> ₹{profile.fees}
            </p>
            <div className="form-actions">
              <Button onClick={() => { setProfile(null); openBooking(profile, "video"); }}>
                Book Video Consultation
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Booking modal */}
      <Modal open={!!booking} onClose={() => setBooking(null)} title="Book Appointment">
        {booking && (
          <div>
            <p>
              <strong>{booking.name}</strong> — {booking.specialization} ({booking.distanceKm} km)
            </p>
            <Field label="Date">
              <input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </Field>
            <Field label="Time">
              <select className="select" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })}>
                {TIME_SLOTS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
            <Field label="Consultation type">
              <div className="chip-row">
                <button className={cx("chip", form.mode === "video" && "chip-active")} onClick={() => setForm({ ...form, mode: "video" })}>
                  🎥 Video
                </button>
                <button className={cx("chip", form.mode === "audio" && "chip-active")} onClick={() => setForm({ ...form, mode: "audio" })}>
                  🎙️ Audio
                </button>
              </div>
            </Field>
            <Field label="What symptoms are you having?" hint="This helps the doctor prepare for your consultation.">
              <textarea className="textarea" value={form.symptoms} onChange={(e) => setForm({ ...form, symptoms: e.target.value })} placeholder="e.g. fever and cough since two days" />
            </Field>
            <div className="form-actions">
              <Button variant="secondary" onClick={() => setBooking(null)}>
                Cancel
              </Button>
              <Button loading={sending} onClick={submitBooking}>
                Confirm Booking
              </Button>
            </div>
            <p className="small muted" style={{ marginTop: 10 }}>
              Appointment on {formatDate(form.date)} at {form.time}. The doctor will confirm shortly.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
