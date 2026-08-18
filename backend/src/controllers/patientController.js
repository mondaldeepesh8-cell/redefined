/**
 * ResQRoute — patient controller: appointments, consultations, prescriptions,
 * medicines, reminders, records, notifications, emergency & ambulance.
 */
const db = require("../models");
const ambulanceService = require("../services/ambulanceService");
const { ok, fail, asyncHandler, nowIso, todayStr } = require("../utils");

const BED_TYPES = ["general", "icu", "emergency"];

// ------------------------------------------------------------ appointments

exports.listAppointments = asyncHandler(async (req, res) => {
  const list = db
    .all("appointments")
    .filter((a) => a.patientId === req.user.id)
    .map((a) => ({ ...a, doctor: db.findById("doctors", a.doctorId) || null }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  return ok(res, list);
});

exports.createAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, time, mode, symptoms } = req.body || {};
  if (!doctorId || !date || !time) {
    return fail(res, 400, "Please choose a doctor, date and time slot.");
  }
  const doctor = db.findById("doctors", doctorId);
  if (!doctor) return fail(res, 404, "Doctor not found.");
  const appointment = db.insert("appointments", {
    patientId: req.user.id,
    doctorId,
    date,
    time,
    mode: ["video", "audio"].includes(mode) ? mode : "video",
    symptoms: symptoms || "",
    status: "pending",
  });
  if (doctor.userId) {
    db.addNotification(doctor.userId, {
      type: "appointment",
      title: "New appointment request",
      message: `${req.user.name} booked a ${appointment.mode} consultation on ${date} at ${time}.`,
      link: "/doctor",
    });
  }
  db.addNotification(req.user.id, {
    type: "appointment",
    title: "Appointment requested",
    message: `Your appointment with ${doctor.name} on ${date} at ${time} has been sent for confirmation.`,
    link: "/status",
  });
  return ok(res, appointment, "Appointment requested successfully.");
});

exports.cancelAppointment = asyncHandler(async (req, res) => {
  const appt = db.findById("appointments", req.params.id);
  if (!appt || appt.patientId !== req.user.id) return fail(res, 404, "Appointment not found.");
  if (appt.status === "completed" || appt.status === "cancelled") {
    return fail(res, 400, "This appointment can no longer be cancelled.");
  }
  const updated = db.update("appointments", appt.id, { status: "cancelled" });
  return ok(res, updated, "Appointment cancelled.");
});

// ------------------------------------------------------------ consultations

exports.listConsultations = asyncHandler(async (req, res) => {
  const list = db
    .all("consultations")
    .filter((c) => c.patientId === req.user.id)
    .map((c) => ({ ...c, doctor: db.findById("doctors", c.doctorId) || null }))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  return ok(res, list);
});

// ------------------------------------------------------------ prescriptions

exports.listPrescriptions = asyncHandler(async (req, res) => {
  const list = db
    .all("prescriptions")
    .filter((p) => p.patientId === req.user.id)
    .map((p) => ({ ...p, doctor: db.findById("doctors", p.doctorId) || null }))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  return ok(res, list);
});

// ------------------------------------------------------------ medicines

exports.listMedicines = asyncHandler(async (req, res) => {
  const list = db
    .all("medicines")
    .filter((m) => m.patientId === req.user.id)
    .map((m) => ({ ...m, reminder: db.findOne("reminders", (r) => r.medicineId === m.id) || null }))
    .sort((a, b) => (a.status === "active" ? -1 : 1));
  return ok(res, list);
});

// ------------------------------------------------------------ reminders

function computeReminder(r) {
  const now = new Date();
  const start = new Date(`${r.startDate}T00:00:00`);
  const elapsedDays = Math.floor((now - start) / 86400000) + 1;
  const days = Math.max(0, Math.min(r.durationDays, elapsedDays));
  const slots = [];
  for (let d = 1; d <= days; d++) {
    for (const t of r.times) {
      const [hh, mm] = t.split(":").map(Number);
      const slotDate = new Date(start);
      slotDate.setDate(start.getDate() + d - 1);
      slotDate.setHours(hh, mm, 0, 0);
      const confirmed = r.confirmations.find((c) => c.day === d && c.time === t);
      let status;
      if (confirmed) status = confirmed.status;
      else if (slotDate.getTime() <= now.getTime()) status = "missed";
      else status = "upcoming";
      slots.push({ day: d, time: t, status, at: slotDate.toISOString() });
    }
  }
  const passed = slots.filter((s) => s.status !== "upcoming");
  const taken = passed.filter((s) => s.status === "taken").length;
  const missed = passed.filter((s) => s.status === "missed").length;
  const upcoming = slots.filter((s) => s.status === "upcoming");
  const pendingMissed = passed.filter((s) => s.status === "missed");
  return {
    ...r,
    slots,
    adherence: passed.length ? Math.round((taken / passed.length) * 100) : null,
    taken,
    missed,
    upcoming,
    hasPendingMissed: pendingMissed.length > 0,
  };
}

exports.listReminders = asyncHandler(async (req, res) => {
  const reminders = db
    .all("reminders")
    .filter((r) => r.patientId === req.user.id)
    .map(computeReminder);
  return ok(res, reminders);
});

exports.createReminder = asyncHandler(async (req, res) => {
  const { medicineId, medicineName, dose, times, durationDays } = req.body || {};
  if (!medicineName || !Array.isArray(times) || times.length === 0 || !durationDays) {
    return fail(res, 400, "Please add medicine name, dose times and duration.");
  }
  const reminder = db.insert("reminders", {
    patientId: req.user.id,
    medicineId: medicineId || null,
    medicineName,
    dose: dose || "1 dose",
    times,
    durationDays: Number(durationDays),
    startDate: todayStr(),
    confirmations: [],
  });
  return ok(res, reminder, "Reminder set. ResQRoute will help you stay on track.");
});

exports.updateReminder = asyncHandler(async (req, res) => {
  const reminder = db.findById("reminders", req.params.id);
  if (!reminder || reminder.patientId !== req.user.id) return fail(res, 404, "Reminder not found.");
  const { times, dose, durationDays, medicineName } = req.body || {};
  const patch = {};
  if (Array.isArray(times)) patch.times = times;
  if (dose) patch.dose = dose;
  if (durationDays) patch.durationDays = Number(durationDays);
  if (medicineName) patch.medicineName = medicineName;
  return ok(res, db.update("reminders", reminder.id, patch), "Reminder updated.");
});

exports.deleteReminder = asyncHandler(async (req, res) => {
  const reminder = db.findById("reminders", req.params.id);
  if (!reminder || reminder.patientId !== req.user.id) return fail(res, 404, "Reminder not found.");
  db.remove("reminders", reminder.id);
  return ok(res, null, "Reminder removed.");
});

/** POST /reminders/:id/confirm — patient confirms a dose as taken. */
exports.confirmDose = asyncHandler(async (req, res) => {
  const reminder = db.findById("reminders", req.params.id);
  if (!reminder || reminder.patientId !== req.user.id) return fail(res, 404, "Reminder not found.");
  const { day, time } = req.body || {};
  if (!day || !time) return fail(res, 400, "Day and time are required.");
  const confirmations = reminder.confirmations.filter(
    (c) => !(c.day === Number(day) && c.time === time)
  );
  confirmations.push({
    day: Number(day),
    time,
    status: "taken",
    confirmedAt: nowIso(),
  });
  db.update("reminders", reminder.id, { confirmations });
  const updated = db.findById("reminders", reminder.id);
  return ok(res, computeReminder(updated), "Dose confirmed. Well done!");
});

// ------------------------------------------------------------ records

exports.listRecords = asyncHandler(async (req, res) => {
  const records = db
    .all("records")
    .filter((r) => r.patientId === req.user.id)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  return ok(res, records);
});

exports.uploadRecord = asyncHandler(async (req, res) => {
  const { title, type, content } = req.body || {};
  if (!title) return fail(res, 400, "Please add a title for the report.");
  const record = db.insert("records", {
    patientId: req.user.id,
    type: ["report", "lab", "prescription", "consultation"].includes(type) ? type : "report",
    title,
    content: content || "",
    date: nowIso(),
    doctorId: null,
    fileUrl: null,
  });
  return ok(res, record, "Report saved to your health records.");
});

// ------------------------------------------------------------ notifications

exports.listNotifications = asyncHandler(async (req, res) => {
  const list = db
    .all("notifications")
    .filter((n) => n.userId === req.user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return ok(res, list);
});

exports.markRead = asyncHandler(async (req, res) => {
  const n = db.findById("notifications", req.params.id);
  if (!n || n.userId !== req.user.id) return fail(res, 404, "Notification not found.");
  return ok(res, db.update("notifications", n.id, { read: true }));
});

exports.markAllRead = asyncHandler(async (req, res) => {
  db.all("notifications")
    .filter((n) => n.userId === req.user.id && !n.read)
    .forEach((n) => db.update("notifications", n.id, { read: true }));
  return ok(res, null, "All notifications marked as read.");
});

// ------------------------------------------------------------ emergency

/** GET /api/emergency/nearest — nearest emergency services for the patient. */
exports.nearestEmergency = asyncHandler(async (req, res) => {
  const patient = db.userById(req.user.id);
  const loc = (patient && patient.location) || { lat: 23.2325, lng: 87.0713 };
  const hospitals = db
    .all("hospitals")
    .filter((h) => h.open && h.beds.emergency.available > 0)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 3);
  const ambulances = ambulanceService
    .listForPatient()
    .filter((a) => a.status === "available")
    .slice(0, 3);
  return ok(res, { location: loc, hospitals, ambulances });
});

/** POST /api/emergency/request — raise an emergency request. */
exports.raiseEmergency = asyncHandler(async (req, res) => {
  const { type, location } = req.body || {};
  if (!["ambulance", "hospital", "doctor", "location"].includes(type)) {
    return fail(res, 400, "Please choose a valid emergency type.");
  }
  const patient = db.userById(req.user.id);
  const emergencyRequest = db.insert("emergencyRequests", {
    patientId: req.user.id,
    type,
    location: location || (patient && patient.location) || { name: "Bankura", lat: 23.2325, lng: 87.0713 },
    status: "pending",
    createdAt: nowIso(),
  });
  let booking = null;
  if (type === "ambulance") {
    const ambulance = db
      .all("ambulances")
      .filter((a) => a.status === "available")
      .sort((a, b) => a.distanceKm - b.distanceKm)[0];
    if (ambulance) {
      booking = ambulanceService.bookAmbulance(
        req.user.id,
        ambulance.id,
        "Nearest emergency facility"
      );
    }
  }
  db.addNotification(req.user.id, {
    type: "emergency",
    title: "Emergency request received",
    message: "Help is being arranged. Keep your location on and stay calm.",
    link: "/emergency",
  });
  return ok(
    res,
    { emergencyRequest, booking: booking ? booking.booking : null, ambulance: booking ? booking.ambulance : null },
    "Emergency request received."
  );
});

// ------------------------------------------------------------ ambulances

exports.listAmbulances = asyncHandler(async (req, res) => {
  return ok(res, ambulanceService.listForPatient());
});

exports.bookAmbulance = asyncHandler(async (req, res) => {
  const { ambulanceId, destination } = req.body || {};
  if (!ambulanceId) return fail(res, 400, "Please choose an ambulance.");
  try {
    const result = ambulanceService.bookAmbulance(req.user.id, ambulanceId, destination);
    return ok(res, result, "Ambulance booked! It is on the way to you.");
  } catch (e) {
    return fail(res, e.status || 400, e.message);
  }
});

exports.getBooking = asyncHandler(async (req, res) => {
  const booking = db.findById("bookings", req.params.id);
  if (!booking || booking.patientId !== req.user.id) return fail(res, 404, "Booking not found.");
  return ok(res, { ...booking, ambulance: db.findById("ambulances", booking.ambulanceId) || null });
});

exports.cancelBooking = asyncHandler(async (req, res) => {
  try {
    const booking = ambulanceService.cancelBooking(req.params.id, req.user.id);
    return ok(res, booking, "Ambulance booking cancelled.");
  } catch (e) {
    return fail(res, e.status || 400, e.message);
  }
});

// ------------------------------------------------------------ status summary

/** GET /api/status — aggregated patient status. */
exports.patientStatus = asyncHandler(async (req, res) => {
  const patientId = req.user.id;
  const now = new Date();
  const appointments = db
    .all("appointments")
    .filter((a) => a.patientId === patientId && a.status !== "cancelled")
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  const upcoming = appointments.find((a) => a.status !== "completed" && new Date(`${a.date}T00:00`) >= now) || appointments[appointments.length - 1] || null;
  const booking = db
    .all("bookings")
    .filter((b) => b.patientId === patientId && !["cancelled", "arrived"].includes(b.status))
    .sort((a, b) => new Date(b.bookedAt) - new Date(a.bookedAt))[0] || null;
  const bedRequest = db
    .all("bedRequests")
    .filter((b) => b.patientId === patientId)
    .sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt))[0] || null;
  const reminders = db
    .all("reminders")
    .filter((r) => r.patientId === patientId)
    .map(computeReminder);
  const totalPassed = reminders.reduce((s, r) => s + r.taken + r.missed, 0);
  const totalTaken = reminders.reduce((s, r) => s + r.taken, 0);
  const adherence = totalPassed ? Math.round((totalTaken / totalPassed) * 100) : null;
  const nearestHospital = [...db.all("hospitals")].sort((a, b) => a.distanceKm - b.distanceKm)[0] || null;
  const nextConsultation =
    db
      .all("consultations")
      .filter((c) => c.patientId === patientId && c.status === "in-progress")
      .sort((a, b) => new Date(b.date) - new Date(a.date))[0] || null;

  const status = {
    upcomingAppointment: upcoming ? { ...upcoming, doctor: db.findById("doctors", upcoming.doctorId) || null } : null,
    ambulanceBooking: booking ? { ...booking, ambulance: db.findById("ambulances", booking.ambulanceId) || null } : null,
    bedRequest: bedRequest ? { ...bedRequest, hospital: db.findById("hospitals", bedRequest.hospitalId) || null } : null,
    adherence,
    nextConsultation: nextConsultation ? { ...nextConsultation, doctor: db.findById("doctors", nextConsultation.doctorId) || null } : null,
    nearestHospital,
  };
  return ok(res, status);
});
