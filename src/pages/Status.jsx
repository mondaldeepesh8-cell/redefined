import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import { statusService } from "../services";
import { Button, Card, EmptyState, SectionHeading, SkeletonCards, StatusBadge } from "../components/common/UI.jsx";
import { cx, formatDate, statusMeta } from "../utils/format.js";

const AMB_STEPS = ["booked", "assigned", "on-the-way", "arrived"];

export default function Status() {
  const { toast } = useApp();
  const navigate = useNavigate();
  const [status, setStatus] = useState(null);

  useEffect(() => {
    statusService
      .get()
      .then(setStatus)
      .catch((e) => toast(e.message, "error"));
  }, [toast]);

  if (!status) return <SkeletonCards count={3} />;

  const booking = status.ambulanceBooking;
  const activeIdx = booking ? AMB_STEPS.indexOf(booking.status) : -1;

  return (
    <div>
      <SectionHeading title="My Status" sub="Everything happening in your care journey" />

      {/* Ambulance */}
      <Card title="🚑 Ambulance status" sub={booking ? `${booking.ambulance ? booking.ambulance.name : "Ambulance"} — ${statusMeta(booking.status).label}` : "No active ambulance booking"}>
        {booking ? (
          <div className="status-stepper">
            {AMB_STEPS.map((s, i) => (
              <div key={s} className={cx("step-row", i < activeIdx && "done", i === activeIdx && "active")}>
                <div className="step-rail">
                  <span className="step-node">{i < activeIdx ? "✓" : i + 1}</span>
                  {i < AMB_STEPS.length - 1 && <span className="step-rail-line" />}
                </div>
                <div className="step-body">
                  <strong>{statusMeta(s).label}</strong>
                  {i === activeIdx && (
                    <p className="small muted">ETA ≈ {booking.etaMinutes} min · {booking.destination}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="small muted">No ambulance is on the way right now.</p>
        )}
        <Button size="sm" variant="secondary" onClick={() => navigate("/ambulance")}>
          Go to Ambulance
        </Button>
      </Card>

      {/* Appointment */}
      <Card
        title="📅 Upcoming appointment"
        sub={
          status.upcomingAppointment
            ? `${status.upcomingAppointment.doctor ? status.upcomingAppointment.doctor.name : ""} · ${formatDate(status.upcomingAppointment.date)} at ${status.upcomingAppointment.time}`
            : "No upcoming appointment"
        }
        style={{ marginTop: 14 }}
      >
        {status.upcomingAppointment && (
          <div className="row-between">
            <StatusBadge status={status.upcomingAppointment.status} />
            <Button size="sm" variant="secondary" onClick={() => navigate("/consultation")}>
              View
            </Button>
          </div>
        )}
      </Card>

      {/* Bed request */}
      <Card
        title="🛏️ Hospital bed request"
        sub={
          status.bedRequest
            ? `${status.bedRequest.hospital ? status.bedRequest.hospital.name : ""} — ${status.bedRequest.bedType} bed`
            : "No bed request"
        }
        style={{ marginTop: 14 }}
      >
        {status.bedRequest && (
          <div className="row-between">
            <StatusBadge status={status.bedRequest.status} />
            <Button size="sm" variant="secondary" onClick={() => navigate("/hospitals")}>
              Find hospital
            </Button>
          </div>
        )}
      </Card>

      {/* Medicine adherence */}
      <Card title="💊 Medicine adherence" style={{ marginTop: 14 }}>
        {status.adherence !== null && status.adherence !== undefined ? (
          <div className="adherence-wrap">
            <div className="adherence-bar">
              <div className="adherence-fill" style={{ width: `${status.adherence}%` }} />
            </div>
            <p className="small" style={{ marginTop: 6, fontWeight: 700 }}>
              {status.adherence}% of scheduled doses taken
            </p>
            <Button size="sm" variant="secondary" onClick={() => navigate("/medicines")}>
              Open My Medicines
            </Button>
          </div>
        ) : (
          <EmptyState icon="💊" title="No medicines yet." message="Your prescriptions will be tracked here." />
        )}
      </Card>

      {/* Nearest hospital */}
      {status.nearestHospital && (
        <Card title="🏥 Your nearest available hospital" style={{ marginTop: 14 }}>
          <p className="small">
            <strong>{status.nearestHospital.name}</strong> — {status.nearestHospital.distanceKm} km
          </p>
          <p className="small muted">
            General: {status.nearestHospital.beds.general.available} · ICU: {status.nearestHospital.beds.icu.available} · Emergency: {status.nearestHospital.beds.emergency.available}
          </p>
          <Button size="sm" variant="secondary" onClick={() => navigate("/hospitals")}>
            Check more hospitals
          </Button>
        </Card>
      )}

      {/* Next consultation */}
      {status.nextConsultation && (
        <Card title="📹 Consultation in progress" style={{ marginTop: 14 }}>
          <p className="small">
            {status.nextConsultation.doctor ? status.nextConsultation.doctor.name : "Doctor"} · {status.nextConsultation.mode}
          </p>
          <Button size="sm" onClick={() => navigate("/consultation")}>
            Join consultation
          </Button>
        </Card>
      )}
    </div>
  );
}
