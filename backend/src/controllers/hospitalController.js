/**
 * ResQRoute — hospital & beds controller (includes admin management).
 */
const db = require("../models");
const { ok, fail, asyncHandler, todayStr, nowIso } = require("../utils");

const BED_TYPES = ["general", "icu", "emergency"];

/** GET /api/hospitals — list with filters: type, hasBed, q. */
exports.listHospitals = asyncHandler(async (req, res) => {
  const { type, hasBed, q } = req.query;
  let hospitals = db.all("hospitals");
  if (type && type !== "all") {
    hospitals = hospitals.filter((h) => h.type.toLowerCase() === String(type).toLowerCase());
  }
  if (hasBed && BED_TYPES.includes(hasBed)) {
    hospitals = hospitals.filter((h) => (h.beds[hasBed] || {}).available > 0);
  }
  if (q) {
    const needle = String(q).toLowerCase();
    hospitals = hospitals.filter((h) => h.name.toLowerCase().includes(needle));
  }
  hospitals = [...hospitals].sort((a, b) => a.distanceKm - b.distanceKm);
  return ok(res, hospitals);
});

/** GET /api/hospitals/:id */
exports.getHospital = asyncHandler(async (req, res) => {
  const hospital = db.findById("hospitals", req.params.id);
  if (!hospital) return fail(res, 404, "Hospital not found.");
  return ok(res, hospital);
});

/** POST /api/hospitals/:id/request-bed — patient requests a bed. */
exports.requestBed = asyncHandler(async (req, res) => {
  const hospital = db.findById("hospitals", req.params.id);
  if (!hospital) return fail(res, 404, "Hospital not found.");
  const bedType = req.body.bedType;
  if (!BED_TYPES.includes(bedType)) {
    return fail(res, 400, "Please choose a valid bed type (general, ICU or emergency).");
  }
  const existing = db.findOne(
    "bedRequests",
    (b) => b.patientId === req.user.id && b.hospitalId === hospital.id && b.status === "pending"
  );
  if (existing) {
    return fail(res, 400, "You already have a pending bed request for this hospital.");
  }
  const bedRequest = db.insert("bedRequests", {
    patientId: req.user.id,
    hospitalId: hospital.id,
    bedType,
    status: "pending",
    requestedAt: nowIso(),
  });
  db.addNotification(req.user.id, {
    type: "bed",
    title: "Bed request received",
    message: `${hospital.name} has received your request for a ${bedType} bed. The hospital will confirm shortly.`,
    link: "/status",
  });
  return ok(
    res,
    { bedRequest, hospital: db.sanitizeUser ? { ...hospital } : hospital },
    "Bed request sent. The hospital will confirm availability."
  );
});

// ------------------------------------------------------------- ADMIN

/** GET /api/hospitals/admin/stats — admin dashboard summary. */
exports.adminStats = asyncHandler(async (req, res) => {
  const hospitals = db.all("hospitals");
  const beds = { general: 0, icu: 0, emergency: 0 };
  hospitals.forEach((h) => {
    beds.general += h.beds.general.available;
    beds.icu += h.beds.icu.available;
    beds.emergency += h.beds.emergency.available;
  });
  const stats = {
    totalPatients: db.count("users", (u) => u.role === "patient"),
    todayAppointments: db.count("appointments", (a) => a.date === todayStr()),
    totalBeds: beds.general + beds.icu + beds.emergency,
    beds,
    availableDoctors: db.count("doctors", (d) => d.available),
    totalDoctors: db.count("doctors"),
    ambulancesAvailable: db.count("ambulances", (a) => a.status === "available"),
    ambulancesTotal: db.count("ambulances"),
    pendingEmergency: db.count("emergencyRequests", (e) => e.status === "pending"),
    pendingBedRequests: db.count("bedRequests", (b) => b.status === "pending"),
    todayConsultations: db.count("consultations", (c) => c.date.slice(0, 10) === todayStr()),
  };
  return ok(res, stats);
});

/** PATCH /api/hospitals/:id/beds — adjust bed availability. */
exports.updateBeds = asyncHandler(async (req, res) => {
  const hospital = db.findById("hospitals", req.params.id);
  if (!hospital) return fail(res, 404, "Hospital not found.");
  const { bedType, change } = req.body || {};
  if (!BED_TYPES.includes(bedType) || typeof change !== "number") {
    return fail(res, 400, "Please provide a valid bed type and change (+1/-1).");
  }
  const beds = hospital.beds[bedType];
  const next = Math.max(0, Math.min(beds.total, beds.available + change));
  db.update("hospitals", hospital.id, {
    beds: { ...hospital.beds, [bedType]: { ...beds, available: next } },
    lastUpdated: nowIso(),
  });
  const updated = db.findById("hospitals", hospital.id);
  return ok(res, updated, `${bedType} bed availability updated for ${hospital.name}.`);
});

/** GET /api/hospitals/admin/bed-requests */
exports.listBedRequests = asyncHandler(async (req, res) => {
  const requests = db
    .all("bedRequests")
    .map((r) => {
      const hospital = db.findById("hospitals", r.hospitalId);
      const patient = db.userById(r.patientId);
      return { ...r, hospital: hospital || null, patient: db.sanitizeUser(patient) };
    })
    .sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));
  return ok(res, requests);
});

/** PATCH /api/hospitals/admin/ambulances/:id — admin updates ambulance status. */
exports.adminUpdateAmbulance = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  if (!["available", "on-mission", "maintenance"].includes(status)) {
    return fail(res, 400, "Invalid ambulance status.");
  }
  const ambulance = db.findById("ambulances", req.params.id);
  if (!ambulance) return fail(res, 404, "Ambulance not found.");
  return ok(res, db.update("ambulances", ambulance.id, { status }), "Ambulance status updated.");
});

/** PATCH /api/hospitals/admin/doctors/:id — admin updates doctor availability. */
exports.adminUpdateDoctor = asyncHandler(async (req, res) => {
  const { available } = req.body || {};
  if (typeof available !== "boolean") return fail(res, 400, "available must be true or false.");
  const doctor = db.findById("doctors", req.params.id);
  if (!doctor) return fail(res, 404, "Doctor not found.");
  return ok(res, db.update("doctors", doctor.id, { available }), "Doctor availability updated.");
});

/** PATCH /api/hospitals/admin/bed-requests/:id — confirm or decline. */
exports.updateBedRequest = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  if (!["confirmed", "declined"].includes(status)) {
    return fail(res, 400, "Status must be confirmed or declined.");
  }
  const req_ = db.findById("bedRequests", req.params.id);
  if (!req_) return fail(res, 404, "Bed request not found.");
  db.update("bedRequests", req_.id, { status, updatedAt: nowIso() });
  const hospital = db.findById("hospitals", req_.hospitalId);
  if (status === "confirmed") {
    db.update("hospitals", hospital.id, {
      beds: {
        ...hospital.beds,
        [req_.bedType]: {
          ...hospital.beds[req_.bedType],
          available: Math.max(0, hospital.beds[req_.bedType].available - 1),
        },
      },
      lastUpdated: nowIso(),
    });
  }
  db.addNotification(req_.patientId, {
    type: "bed",
    title: status === "confirmed" ? "Bed confirmed" : "Bed request update",
    message:
      status === "confirmed"
        ? `${hospital.name} confirmed a ${req_.bedType} bed for you. Please reach the hospital at the earliest.`
        : `${hospital.name} could not confirm your ${req_.bedType} bed request. Check other nearby hospitals on ResQRoute.`,
    link: "/status",
  });
  return ok(res, db.findById("bedRequests", req_.id), "Bed request updated.");
});
