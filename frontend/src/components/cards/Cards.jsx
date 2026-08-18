import React from "react";
import { Button, StatusBadge } from "../common/UI.jsx";
import { cx, timeAgo, formatDate, formatDateTime, bedTone, initials } from "../../utils/format.js";

function BedChip({ label, available, total }) {
  const tone = bedTone(available, total);
  return (
    <span className={cx("bed-chip", tone)}>
      {label}: <b>{available}</b>/{total} available
    </span>
  );
}

/* ------------------------------------------------------------ HospitalCard */
export function HospitalCard({ hospital, onView, onDirections, onRequestBed }) {
  return (
    <div className="card hospital-card">
      <div className="hosp-head">
        <div>
          <h3 className="card-title">{hospital.name}</h3>
          <p className="card-sub">
            📍 {hospital.distanceKm} km away · {hospital.address}
          </p>
        </div>
        <StatusBadge status={hospital.open ? "open" : "closed"} />
      </div>
      <div className="bed-chips">
        <BedChip label="General" available={hospital.beds.general.available} total={hospital.beds.general.total} />
        <BedChip label="ICU" available={hospital.beds.icu.available} total={hospital.beds.icu.total} />
        <BedChip label="Emergency" available={hospital.beds.emergency.available} total={hospital.beds.emergency.total} />
      </div>
      <p className="small muted">
        🏥 {hospital.type} · Last updated: {timeAgo(hospital.lastUpdated)}
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Button size="sm" variant="secondary" onClick={onView}>
          View Hospital
        </Button>
        <Button size="sm" variant="secondary" onClick={onDirections}>
          Get Directions
        </Button>
        <Button size="sm" onClick={onRequestBed}>
          Request Bed
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ DoctorCard */
export function DoctorCard({ doctor, onBook, onVideo, onProfile }) {
  return (
    <div className="card doctor-card">
      <span className="avatar avatar-lg">{initials(doctor.name)}</span>
      <div className="doctor-info">
        <div className="row-between">
          <h3 className="card-title">{doctor.name}</h3>
          <span className="rating-star">★ {doctor.rating || "—"}</span>
        </div>
        <p className="card-sub">{doctor.specialization}</p>
        <p className="small muted">
          🏥 {doctor.hospital ? doctor.hospital.name : "—"} · 📍 {doctor.distanceKm} km away
        </p>
        <div className="row-center small" style={{ margin: "6px 0" }}>
          <StatusBadge status={doctor.available ? "available" : "unavailable"} />
          {doctor.consultationTypes.map((t) => (
            <span className="consult-tag" key={t}>
              {t === "video" ? "🎥 Video" : "🎙️ Audio"}
            </span>
          ))}
          <span className="muted">₹{doctor.fees}</span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button size="sm" onClick={onBook}>
            Book Appointment
          </Button>
          <Button size="sm" variant="secondary" onClick={onVideo}>
            Video Consult
          </Button>
          <Button size="sm" variant="ghost" onClick={onProfile}>
            View Profile
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ AmbulanceCard */
export function AmbulanceCard({ ambulance, onBook, onCall }) {
  return (
    <div className="card ambulance-card">
      <span className="avatar" style={{ background: "#e0f2fe", color: "#075985" }}>
        🚑
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="row-between">
          <h3 className="card-title">{ambulance.name}</h3>
          <StatusBadge status={ambulance.status} />
        </div>
        <p className="card-sub">
          📍 {ambulance.distanceKm} km away
          {ambulance.etaMinutes ? ` · ETA ≈ ${ambulance.etaMinutes} min` : ""}
        </p>
        <p className="small muted">
          {ambulance.type} · Driver: {ambulance.driver}
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
          <Button
            size="sm"
            variant={ambulance.status === "available" ? "primary" : "secondary"}
            disabled={ambulance.status !== "available"}
            onClick={onBook}
          >
            {ambulance.status === "available" ? "Book Ambulance" : "Not Available"}
          </Button>
          {ambulance.phone && ambulance.phone !== "—" && (
            <Button size="sm" variant="secondary" onClick={onCall}>
              📞 Call Driver
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ MedicineCard */
export function MedicineCard({ medicine, onSetReminder, onView }) {
  return (
    <div className="card medicine-card">
      <div className="row-between">
        <h3 className="card-title">💊 {medicine.name}</h3>
        <StatusBadge status={medicine.status || "active"} />
      </div>
      <p className="card-sub">
        {medicine.dose} · {medicine.frequency} · {medicine.duration}
      </p>
      {medicine.instructions && <p className="small muted">ℹ️ {medicine.instructions}</p>}
      {medicine.reminder ? (
        <p className="small" style={{ color: "var(--rq-success)", fontWeight: 700 }}>
          ⏰ Reminder set · {medicine.reminder.times.join(", ")}
        </p>
      ) : (
        <div>
          <Button size="sm" onClick={() => onSetReminder(medicine)}>
            ⏰ Set Reminder
          </Button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ AppointmentCard */
export function AppointmentCard({ appointment, onCancel, onStart }) {
  const d = appointment.doctor || {};
  return (
    <div className="card appointment-card">
      <div className="row-between">
        <h3 className="card-title">{d.name || "Doctor"}</h3>
        <StatusBadge status={appointment.status} />
      </div>
      <p className="card-sub">{d.specialization || ""}</p>
      <p className="small">
        📅 {formatDate(appointment.date)} at {appointment.time} ·{" "}
        {appointment.mode === "video" ? "🎥 Video" : "🎙️ Audio"} consultation
      </p>
      {appointment.symptoms && (
        <p className="small muted">Symptoms: {appointment.symptoms}</p>
      )}
      {(appointment.status === "confirmed" || appointment.status === "pending") && (
        <div style={{ display: "flex", gap: 8 }}>
          {onCancel && (
            <Button size="sm" variant="danger" onClick={onCancel}>
              Cancel
            </Button>
          )}
          {onStart && (
            <Button size="sm" onClick={onStart}>
              Start Consultation
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ NotificationCard */
export function NotificationCard({ notification, onOpen }) {
  const icons = {
    medicine: "💊",
    appointment: "📅",
    ambulance: "🚑",
    bed: "🛏️",
    prescription: "🧾",
    consultation: "📹",
    emergency: "🚨",
    system: "ℹ️",
  };
  return (
    <button
      className={cx("notif-item", !notification.read && "unread")}
      onClick={() => onOpen && onOpen(notification)}
      style={{ width: "100%", textAlign: "left", cursor: "pointer", fontFamily: "inherit", fontSize: 15 }}
    >
      <span className="notif-ico">{icons[notification.type] || "🔔"}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <strong style={{ display: "block" }}>{notification.title}</strong>
        <span className="muted small" style={{ display: "block" }}>
          {notification.message}
        </span>
        <span className="muted small" style={{ display: "block", marginTop: 4 }}>
          {formatDateTime(notification.createdAt)}
        </span>
      </span>
      {!notification.read && <span className="status-dot blue" style={{ marginTop: 6 }} />}
    </button>
  );
}

/* ------------------------------------------------------------ StatCard */
export function StatCard({ icon, value, label, tone = "neutral" }) {
  return (
    <div className="card stat-card">
      <span className="stat-icon">{icon}</span>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}
