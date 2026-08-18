import React, { useEffect, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { hospitalService } from "../services";
import { HospitalCard } from "../components/cards/Cards.jsx";
import MapContainer from "../components/common/MapContainer.jsx";
import { Button, Card, EmptyState, Field, Modal, SearchBar, SectionHeading, SkeletonCards } from "../components/common/UI.jsx";
import { cx, timeAgo, distanceKm } from "../utils/format.js";

const TYPE_FILTERS = [
  { value: "all", label: "All Types" },
  { value: "Government", label: "Government" },
  { value: "Private", label: "Private" },
  { value: "Nursing Home", label: "Nursing Home" },
];

const BED_FILTERS = [
  { value: "", label: "Any Bed" },
  { value: "general", label: "General" },
  { value: "icu", label: "ICU" },
  { value: "emergency", label: "Emergency" },
];

export default function Hospitals() {
  const { toast, lowInternet, location } = useApp();
  const [hospitals, setHospitals] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [bed, setBed] = useState("");
  const [selected, setSelected] = useState(null);
  const [requestHospital, setRequestHospital] = useState(null);
  const [bedType, setBedType] = useState("general");
  const [sending, setSending] = useState(false);

  const load = (params) => {
    setHospitals(null);
    setError("");
    hospitalService
      .list(params)
      .then((list) => {
        if (!list) return setHospitals([]);
        const sorted = (location ? list.map((h) => ({
          ...h,
          distanceKm: distanceKm(location.lat, location.lng, h.lat, h.lng) || h.distanceKm,
        })) : list).sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
        setHospitals(sorted);
      })
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  const applyFilters = () => {
    load({ type: type === "all" ? "" : type, hasBed: bed, q });
  };

  const directionsUrl = (h) =>
    `https://www.openstreetmap.org/?mlat=${h.lat}&mlon=${h.lng}#map=15/${h.lat}/${h.lng}`;

  const requestBed = async () => {
    if (!requestHospital) return;
    setSending(true);
    try {
      await hospitalService.requestBed(requestHospital.id, bedType);
      toast(`Bed request sent to ${requestHospital.name}.`, "success");
      setRequestHospital(null);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <SectionHeading
        title="Available Hospital Beds"
        sub="Check availability BEFORE you travel — demo data"
        right={<span className="badge badge-warning">⚠️ Demo Data</span>}
      />

      <div className="stack" style={{ gap: 10 }}>
        <SearchBar value={q} onChange={setQ} onSearch={applyFilters} placeholder="Search hospital name…" />
        <div className="chip-row">
          {TYPE_FILTERS.map((t) => (
            <button key={t.value} className={cx("chip", type === t.value && "chip-active")} onClick={() => { setType(t.value); setTimeout(applyFilters, 0); }}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="chip-row">
          {BED_FILTERS.map((b) => (
            <button key={b.value} className={cx("chip", bed === b.value && "chip-active")} onClick={() => { setBed(b.value); setTimeout(applyFilters, 0); }}>
              {b.label === "Any Bed" ? "🛏️ Any Bed" : `🛏️ ${b.label} Available`}
            </button>
          ))}
        </div>
      </div>

      {hospitals && (
        <Card className="mini-map-card" title="Map view" sub="Tap a marker to preview that hospital">
          <MapContainer
            markers={hospitals.map((h) => ({
              id: h.id,
              lat: h.lat,
              lng: h.lng,
              type: "hospital",
              label: h.name,
              shortLabel: h.name.split(" ")[0],
              available: h.open && (h.beds.emergency.available > 0 || h.beds.general.available > 0),
            }))}
            patient={{ lat: 23.2325, lng: 87.0713 }}
            simplified={lowInternet}
            onMarkerClick={(m) => {
              const h = hospitals.find((x) => x.id === m.id);
              if (h) setSelected(h);
            }}
            height={260}
          />
        </Card>
      )}

      <p className="small muted" style={{ margin: "14px 0 8px" }}>
        <strong>Availability Information</strong> — Last updated:{" "}
        {hospitals && hospitals.length ? timeAgo(hospitals[0].lastUpdated) : "…"}
      </p>

      {error && <div className="banner banner-danger">{error}</div>}

      {hospitals ? (
        hospitals.length === 0 ? (
          <EmptyState
            icon="🏥"
            title="No hospitals found."
            message="Try expanding your search area or changing the filters."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setQ("");
                  setType("all");
                  setBed("");
                  load();
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="grid">
            {hospitals.map((h) => (
              <HospitalCard
                key={h.id}
                hospital={h}
                onView={() => setSelected(h)}
                onDirections={() => window.open(directionsUrl(h), "_blank")}
                onRequestBed={() => setRequestHospital(h)}
              />
            ))}
          </div>
        )
      ) : (
        <SkeletonCards count={3} />
      )}

      {/* Detail modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? selected.name : ""}>
        {selected && (
          <div className="stack">
            <p className="muted">📍 {selected.distanceKm} km away · {selected.address}</p>
            <p>📞 {selected.phone}</p>
            <div className="bed-chips">
              {["general", "icu", "emergency"].map((b) => (
                <span className="bed-chip ok" key={b}>
                  {b === "general" ? "General" : b === "icu" ? "ICU" : "Emergency"}:{" "}
                  <b>{selected.beds[b].available}</b>/{selected.beds[b].total}
                </span>
              ))}
            </div>
            <p className="small muted">
              Services: {selected.services.join(" · ")}
            </p>
            <p className="small muted">Last updated: {timeAgo(selected.lastUpdated)}</p>
            <div className="form-actions">
              <Button variant="secondary" onClick={() => window.open(directionsUrl(selected), "_blank")}>
                🧭 Get Directions
              </Button>
              <Button onClick={() => setRequestHospital(selected)}>
                Request / Reserve Bed
              </Button>
            </div>
            <p className="small muted">
              ⚠️ Availability information is demo data. A confirmed bed is only
              guaranteed after the hospital confirms your request.
            </p>
          </div>
        )}
      </Modal>

      {/* Request bed modal */}
      <Modal open={!!requestHospital} onClose={() => setRequestHospital(null)} title="Request a Bed">
        {requestHospital && (
          <div>
            <p>
              <strong>{requestHospital.name}</strong>
            </p>
            <Field label="Which type of bed do you need?">
              <select className="select" value={bedType} onChange={(e) => setBedType(e.target.value)}>
                <option value="general">General Bed</option>
                <option value="icu">ICU Bed</option>
                <option value="emergency">Emergency Bed</option>
              </select>
            </Field>
            <div className="form-actions">
              <Button variant="secondary" onClick={() => setRequestHospital(null)}>
                Cancel
              </Button>
              <Button loading={sending} onClick={requestBed}>
                Send Request
              </Button>
            </div>
            <p className="small muted" style={{ marginTop: 10 }}>
              The hospital will confirm availability. Track your request under{" "}
              <strong>My Status</strong>.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
