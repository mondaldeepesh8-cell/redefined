import React, { useEffect, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { adminService, ambulanceService, doctorService, hospitalService } from "../services";
import { StatCard } from "../components/cards/Cards.jsx";
import { Button, Card, SectionHeading, SkeletonCards, StatusBadge } from "../components/common/UI.jsx";

const BED_LABELS = { general: "General", icu: "ICU", emergency: "Emergency" };

export default function Admin() {
  const { toast } = useApp();
  const [stats, setStats] = useState(null);
  const [hospitals, setHospitals] = useState(null);
  const [doctors, setDoctors] = useState(null);
  const [ambulances, setAmbulances] = useState(null);
  const [bedRequests, setBedRequests] = useState(null);

  const loadAll = () => {
    setStats(null);
    Promise.all([
      adminService.stats(),
      hospitalService.list(),
      doctorService.list(),
      ambulanceService.list(),
      adminService.bedRequests(),
    ])
      .then(([s, h, d, a, b]) => {
        setStats(s);
        setHospitals(h);
        setDoctors(d);
        setAmbulances(a);
        setBedRequests(b);
      })
      .catch((e) => toast(e.message, "error"));
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeBeds = async (hospitalId, bedType, change) => {
    try {
      await adminService.updateBeds(hospitalId, bedType, change);
      toast(`${BED_LABELS[bedType]} beds updated.`, "success");
      const h = await hospitalService.list();
      setHospitals(h);
      const s = await adminService.stats();
      setStats(s);
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const toggleDoctor = async (id, available) => {
    try {
      await adminService.updateDoctor(id, !available);
      toast("Doctor availability updated.", "success");
      setDoctors(await doctorService.list());
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const changeAmbulance = async (id, status) => {
    try {
      await adminService.updateAmbulance(id, status);
      toast("Ambulance status updated.", "success");
      setAmbulances(await ambulanceService.list());
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const resolveBedRequest = async (id, status) => {
    try {
      await adminService.updateBedRequest(id, status);
      toast("Bed request updated.", "success");
      loadAll();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  if (!stats) return <SkeletonCards count={4} />;

  return (
    <div>
      <SectionHeading
        title="Hospital Admin Dashboard"
        sub="Manage beds, doctors, ambulances and requests"
        right={<span className="badge badge-warning">Hackathon Prototype — Demo Data</span>}
      />

      <div className="admin-grid">
        <StatCard icon="👥" value={stats.totalPatients} label="Total patients" />
        <StatCard icon="📅" value={stats.todayAppointments} label="Today's appointments" />
        <StatCard icon="🛏️" value={stats.totalBeds} label="Available beds" />
        <StatCard icon="🫁" value={stats.beds.icu} label="ICU beds available" />
        <StatCard icon="👩‍⚕️" value={stats.availableDoctors} label="Doctors available" />
        <StatCard icon="🚑" value={stats.ambulancesAvailable} label="Ambulances available" />
        <StatCard icon="🚨" value={stats.pendingEmergency} label="Pending emergency" />
        <StatCard icon="📨" value={stats.pendingBedRequests} label="Pending bed requests" />
      </div>

      {/* Bed requests */}
      <Card title="📨 Bed requests" style={{ marginTop: 16 }}>
        {bedRequests && bedRequests.length === 0 ? (
          <p className="small muted">No bed requests.</p>
        ) : (
          (bedRequests || []).map((r) => (
            <div key={r.id} className="row-between" style={{ padding: "10px 0", borderBottom: "1px dashed var(--rq-border)" }}>
              <div>
                <strong>{r.patient ? r.patient.name : "Patient"}</strong> — {r.bedType} bed @ {r.hospital ? r.hospital.name : ""}
                <p className="small muted" style={{ margin: 0 }}>
                  <StatusBadge status={r.status} />
                </p>
              </div>
              {r.status === "pending" && (
                <div style={{ display: "flex", gap: 6 }}>
                  <Button size="sm" variant="success" onClick={() => resolveBedRequest(r.id, "confirmed")}>
                    Confirm
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => resolveBedRequest(r.id, "declined")}>
                    Decline
                  </Button>
                </div>
              )}
            </div>
          ))
        )}
      </Card>

      {/* Beds management */}
      <Card title="🛏️ Bed availability management" style={{ marginTop: 16 }}>
        {hospitals && (
          <div className="stack">
            {hospitals.map((h) => (
              <div key={h.id} className="card" style={{ padding: 12, boxShadow: "none" }}>
                <div className="row-between">
                  <strong>{h.name}</strong>
                  <StatusBadge status={h.open ? "open" : "closed"} />
                </div>
                {["general", "icu", "emergency"].map((b) => (
                  <div className="bed-row" key={b}>
                    <span>
                      {BED_LABELS[b]}: <b>{h.beds[b].available}</b>/{h.beds[b].total} available
                    </span>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="stepper-btn" onClick={() => changeBeds(h.id, b, -1)} aria-label={`Decrease ${BED_LABELS[b]} beds`}>
                        −
                      </button>
                      <button className="stepper-btn" onClick={() => changeBeds(h.id, b, 1)} aria-label={`Increase ${BED_LABELS[b]} beds`}>
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Doctors */}
      <Card title="👩‍⚕️ Doctor availability" style={{ marginTop: 16 }}>
        {doctors && (
          <div className="stack">
            {doctors.map((d) => (
              <div key={d.id} className="row-between" style={{ padding: "10px 0", borderBottom: "1px dashed var(--rq-border)" }}>
                <div>
                  <strong>{d.name}</strong> — {d.specialization}
                  <p className="small muted" style={{ margin: 0 }}>
                    <StatusBadge status={d.available ? "available" : "unavailable"} />
                  </p>
                </div>
                <Button size="sm" variant={d.available ? "secondary" : "success"} onClick={() => toggleDoctor(d.id, d.available)}>
                  {d.available ? "Mark unavailable" : "Mark available"}
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Ambulances */}
      <Card title="🚑 Ambulance status" style={{ marginTop: 16 }}>
        {ambulances && (
          <div className="stack">
            {ambulances.map((a) => (
              <div key={a.id} className="row-between">
                <div>
                  <strong>{a.name}</strong> — {a.distanceKm} km · {a.driver}
                </div>
                <select
                  className="select"
                  style={{ width: "auto", minHeight: 40 }}
                  value={a.status}
                  onChange={(e) => changeAmbulance(a.id, e.target.value)}
                  aria-label={`${a.name} status`}
                >
                  <option value="available">Available</option>
                  <option value="on-mission">On Mission</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
