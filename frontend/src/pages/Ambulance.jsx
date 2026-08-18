import React, { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { ambulanceService } from "../services";
import { AmbulanceCard } from "../components/cards/Cards.jsx";
import MapContainer from "../components/common/MapContainer.jsx";
import { Button, Card, EmptyState, Field, Modal, SectionHeading, SkeletonCards, StatusBadge } from "../components/common/UI.jsx";
import { cx, statusMeta, distanceKm, estimateEtaMinutes } from "../utils/format.js";

const STEPS = ["booked", "assigned", "on-the-way", "arrived"];

export default function Ambulance() {
  const { toast, lowInternet, location } = useApp();
  const [ambulances, setAmbulances] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [bookModal, setBookModal] = useState(null);
  const [destination, setDestination] = useState("Nearest emergency facility");
  const [booking, setBooking] = useState(null);
  const [sending, setSending] = useState(false);
  const pollRef = useRef(null);

  const load = () => {
    ambulanceService
      .list()
      .then((list) => {
        if (!list) return setAmbulances([]);
        const updated = location
          ? list.map((a) => {
              const d = distanceKm(location.lat, location.lng, a.lat || 23.235, a.lng || 87.075);
              return {
                ...a,
                distanceKm: d,
                etaMinutes: estimateEtaMinutes(d),
              };
            }).sort((a, b) => a.distanceKm - b.distanceKm)
          : list;
        setAmbulances(updated);
      })
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [location]);

  const book = async () => {
    if (!bookModal) return;
    setSending(true);
    try {
      const result = await ambulanceService.book(bookModal.id, destination);
      setBooking(result.booking);
      setSelected(bookModal);
      setBookModal(null);
      toast(`${result.ambulance.name} booked! It is on the way.`, "success");
      // poll status
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = setInterval(async () => {
        try {
          const b = await ambulanceService.booking(result.booking.id);
          setBooking(b);
          if (b.status === "arrived" || b.status === "cancelled") {
            clearInterval(pollRef.current);
            load();
          }
        } catch (e) {
          clearInterval(pollRef.current);
        }
      }, 2500);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSending(false);
    }
  };

  const cancelBooking = async () => {
    if (!booking) return;
    try {
      await ambulanceService.cancel(booking.id);
      toast("Ambulance booking cancelled.", "success");
      setBooking(null);
      clearInterval(pollRef.current);
      load();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const markers = (ambulances || []).map((a) => ({
    id: a.id,
    lat: a.lat,
    lng: a.lng,
    type: "ambulance",
    label: a.name,
    status: a.status,
  }));

  const route = booking && booking.route ? booking.route : [];
  const activeIdx = booking ? STEPS.indexOf(booking.status) : -1;

  return (
    <div>
      <SectionHeading
        title="Smart Ambulance"
        sub="Book the nearest ambulance and track it live (demo)"
        right={<span className="badge badge-warning">⚠️ Simulated GPS</span>}
      />

      {booking && (
        <Card title={`${booking.ambulance ? booking.ambulance.name : "Ambulance"} — ${statusMeta(booking.status).label}`} sub="Ambulance is on the way">
          <div className="booking-track">
            {STEPS.map((s, i) => (
              <div key={s} className={cx("track-step", i < activeIdx && "done", i === activeIdx && "active")}>
                <span className="track-node">{i < activeIdx ? "✓" : i + 1}</span>
                <span className="track-line" />
                <strong>{statusMeta(s).label}</strong>
              </div>
            ))}
          </div>
          <p className="small" style={{ marginTop: 8 }}>
            ⏱️ Estimated arrival in about <strong>{booking.etaMinutes} minutes</strong> · Destination:{" "}
            {booking.destination}
          </p>
          <div className="form-actions">
            {booking.ambulance && booking.ambulance.phone && (
              <a className="btn btn-success btn-sm" href={`tel:${booking.ambulance.phone.replace(/\s/g, "")}`}>
                📞 Call Driver
              </a>
            )}
            <Button size="sm" variant="danger" onClick={cancelBooking}>
              Cancel Booking
            </Button>
          </div>
        </Card>
      )}

      <Card className="amb-map-wrap" title="Live map" sub={booking ? "Your ambulance route is highlighted" : "Available ambulances near you"}>
        <MapContainer
          markers={markers}
          patient={{ lat: location?.lat || 23.2325, lng: location?.lng || 87.0713 }}
          route={route}
          simplified={lowInternet}
          onMarkerClick={(m) => {
            const a = ambulances.find((x) => x.id === m.id);
            if (a) setSelected(a);
          }}
          height={340}
        />
      </Card>

      {error && <div className="banner banner-danger">{error}</div>}

      <h3 style={{ fontSize: 18, margin: "8px 0" }}>Nearby ambulances</h3>
      {ambulances ? (
        ambulances.length === 0 ? (
          <EmptyState icon="🚑" title="No ambulances nearby." message="Please try again in a few minutes." />
        ) : (
          <div className="grid">
            {ambulances.map((a) => (
              <AmbulanceCard
                key={a.id}
                ambulance={a}
                onBook={() => setBookModal(a)}
                onCall={() => window.open(`tel:${a.phone.replace(/\s/g, "")}`)}
              />
            ))}
          </div>
        )
      ) : (
        <SkeletonCards count={3} />
      )}

      <Modal open={!!bookModal} onClose={() => setBookModal(null)} title="Book Ambulance">
        {bookModal && (
          <div>
            <p>
              <strong>{bookModal.name}</strong> · {bookModal.distanceKm} km away · ETA ≈ {bookModal.etaMinutes} min
            </p>
            <Field label="Where should the ambulance take you?">
              <input className="input" value={destination} onChange={(e) => setDestination(e.target.value)} />
            </Field>
            <div className="form-actions">
              <Button variant="secondary" onClick={() => setBookModal(null)}>
                Cancel
              </Button>
              <Button loading={sending} onClick={book}>
                🚑 Book Ambulance
              </Button>
            </div>
            <p className="small muted" style={{ marginTop: 10 }}>
              Booking uses your saved location. For emergencies, use the red EMERGENCY button.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
