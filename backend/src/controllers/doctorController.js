/**
 * ResQRoute — doctor controller: discovery + doctor dashboard.
 */
const db = require("../models");
const { ok, fail, asyncHandler, nowIso, todayStr } = require("../utils");

/** GET /api/doctors — list with filters: available, specialization, video, q. */
exports.listDoctors = asyncHandler(async (req, res) => {
  const { available, specialization, video, q } = req.query;
  let doctors = db.all("doctors");
  if (available === "true") doctors = doctors.filter((d) => d.available);
  if (specialization && specialization !== "all") {
    doctors = doctors.filter((d) => d.specialization === specialization);
  }
  if (video === "true") doctors = doctors.filter((d) => d.consultationTypes.includes("video"));
  if (q) {
    const needle = String(q).toLowerCase();
    doctors = doctors.filter(
      (d) =>
        d.name.toLowerCase().includes(needle) ||
        d.specialization.toLowerCase().includes(needle)
    );
  }
  doctors = [...doctors]
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .map((d) => ({
      ...d,
      hospital: db.findById("hospitals", d.hospitalId) || null,
    }));
  return ok(res, doctors);
});

/** GET /api/doctors/:id */
exports.getDoctor = asyncHandler(async (req, res) => {
  const doctor = db.findById("doctors", req.params.id);
  if (!doctor) return fail(res, 404, "Doctor not found.");
  return ok(res, {
    ...doctor,
    hospital: db.findById("hospitals", doctor.hospitalId) || null,
  });
});

/** Resolve the logged-in doctor profile from the doctor user. */
function doctorFromUser(userId) {
  return db.findOne("doctors", (d) => d.userId === userId);
}

/** GET /api/doctor/appointments — today's appointments for the logged-in doctor. */
exports.doctorAppointments = asyncHandler(async (req, res) => {
  const doctor = doctorFromUser(req.user.id);
  if (!doctor) return fail(res, 404, "Doctor profile not found for this account.");
  const appointments = db
    .all("appointments")
    .filter((a) => a.doctorId === doctor.id)
    .map((a) => ({
      ...a,
      patient: db.sanitizeUser(db.userById(a.patientId)),
    }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  return ok(res, { doctor, appointments });
});

/** PATCH /api/doctor/availability — toggle availability. */
exports.updateAvailability = asyncHandler(async (req, res) => {
  const doctor = doctorFromUser(req.user.id);
  if (!doctor) return fail(res, 404, "Doctor profile not found for this account.");
  const { available } = req.body || {};
  if (typeof available !== "boolean") return fail(res, 400, "available must be true or false.");
  return ok(res, db.update("doctors", doctor.id, { available }), "Availability updated.");
});

/** POST /api/doctor/consultations — start a consultation for an appointment. */
exports.startConsultation = asyncHandler(async (req, res) => {
  const doctor = doctorFromUser(req.user.id);
  if (!doctor) return fail(res, 404, "Doctor profile not found for this account.");
  const { appointmentId, mode } = req.body || {};
  const appointment = db.findById("appointments", appointmentId);
  if (!appointment || appointment.doctorId !== doctor.id) {
    return fail(res, 404, "Appointment not found.");
  }
  const consultation = db.insert("consultations", {
    appointmentId: appointment.id,
    patientId: appointment.patientId,
    doctorId: doctor.id,
    date: nowIso(),
    mode: mode || appointment.mode || "video",
    status: "in-progress",
    diagnosis: "",
    advice: "",
    followUpDate: null,
    notes: "",
  });
  db.update("appointments", appointment.id, { status: "in-progress" });
  db.addNotification(appointment.patientId, {
    type: "consultation",
    title: "Consultation started",
    message: `Dr. ${doctor.name.replace("Dr. ", "")} has started your consultation.`,
    link: "/consultation",
  });
  return ok(res, consultation, "Consultation started.");
});

/** POST /api/doctor/consultations/:id/prescription — issue digital prescription. */
exports.issuePrescription = asyncHandler(async (req, res) => {
  const doctor = doctorFromUser(req.user.id);
  if (!doctor) return fail(res, 404, "Doctor profile not found for this account.");
  const consultation = db.findById("consultations", req.params.id);
  if (!consultation || consultation.doctorId !== doctor.id) {
    return fail(res, 404, "Consultation not found.");
  }
  const { diagnosis, advice, followUpDate, notes, items } = req.body || {};
  if (!diagnosis || !Array.isArray(items) || items.length === 0) {
    return fail(res, 400, "Please add a diagnosis and at least one medicine.");
  }
  const prescription = db.insert("prescriptions", {
    consultationId: consultation.id,
    patientId: consultation.patientId,
    doctorId: doctor.id,
    date: nowIso(),
    diagnosis,
    advice: advice || "",
    followUpDate: followUpDate || null,
    notes: notes || "",
    items: items.map((it, i) => ({
      id: db.genId("med"),
      name: it.name,
      dose: it.dose,
      frequency: it.frequency,
      duration: it.duration,
      instructions: it.instructions || "",
      order: i,
    })),
  });
  prescription.items.forEach((it) => {
    db.insert("medicines", {
      prescriptionId: prescription.id,
      patientId: consultation.patientId,
      name: it.name,
      dose: it.dose,
      frequency: it.frequency,
      duration: it.duration,
      instructions: it.instructions,
      status: "active",
    });
  });
  db.update("consultations", consultation.id, {
    status: "completed",
    diagnosis,
    advice: advice || "",
    followUpDate: followUpDate || null,
    notes: notes || "",
  });
  db.update("appointments", consultation.appointmentId, { status: "completed" });
  db.addNotification(consultation.patientId, {
    type: "prescription",
    title: "New digital prescription",
    message: `Dr. ${doctor.name.replace("Dr. ", "")} issued a digital prescription with ${items.length} medicine(s). Set reminders in My Medicines.`,
    link: "/medicines",
  });
  return ok(res, { prescription, consultation: db.findById("consultations", consultation.id) }, "Prescription issued.");
});

/** GET /api/doctor/records — authorized patient records (patients the doctor has consulted). */
exports.doctorRecords = asyncHandler(async (req, res) => {
  const doctor = doctorFromUser(req.user.id);
  if (!doctor) return fail(res, 404, "Doctor profile not found for this account.");
  const patientIds = new Set(
    db.all("consultations").filter((c) => c.doctorId === doctor.id).map((c) => c.patientId)
  );
  const records = db
    .all("records")
    .filter((r) => patientIds.has(r.patientId))
    .map((r) => ({ ...r, patient: db.sanitizeUser(db.userById(r.patientId)) }))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  return ok(res, records);
});

exports.todaySummary = asyncHandler(async (req, res) => {
  const doctor = doctorFromUser(req.user.id);
  if (!doctor) return fail(res, 404, "Doctor profile not found for this account.");
  const appts = db.all("appointments").filter((a) => a.doctorId === doctor.id);
  const today = appts.filter((a) => a.date === todayStr());
  return ok(res, {
    doctor,
    todayAppointments: today.length,
    pending: today.filter((a) => a.status === "pending").length,
    confirmed: today.filter((a) => a.status === "confirmed").length,
    completed: today.filter((a) => a.status === "completed").length,
    totalPatients: new Set(appts.map((a) => a.patientId)).size,
  });
});
