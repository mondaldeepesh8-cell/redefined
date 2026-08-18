/**
 * ResQRoute — ambulance booking simulation service.
 * Simulates the Booked → Assigned → On the Way → Arrived lifecycle with
 * timers, ETA calculation and patient notifications.
 */
const db = require("../models");

const timers = new Map();

function computeEta(distanceKm) {
  return Math.max(4, Math.round(distanceKm * 2.2 + 3));
}

/** Book an ambulance for a patient. */
function bookAmbulance(patientId, ambulanceId, destination = "Nearest emergency facility") {
  const ambulance = db.findById("ambulances", ambulanceId);
  if (!ambulance) {
    const err = new Error("Ambulance not found.");
    err.status = 404;
    throw err;
  }
  if (ambulance.status !== "available") {
    const err = new Error(
      "This ambulance is currently on a mission. Please choose an available one."
    );
    err.status = 400;
    throw err;
  }

  db.update("ambulances", ambulanceId, { status: "on-mission" });

  const patient = db.userById(patientId);
  const eta = computeEta(ambulance.distanceKm);
  const route = buildRoute(patient, ambulance);

  const booking = db.insert("bookings", {
    patientId,
    ambulanceId,
    status: "booked",
    bookedAt: new Date().toISOString(),
    etaMinutes: eta,
    destination,
    route,
  });

  db.addNotification(patientId, {
    type: "ambulance",
    title: "Ambulance booked",
    message: `${ambulance.name} has been booked. It will reach you in about ${eta} minutes.`,
    link: "/ambulance",
  });

  scheduleNext(booking.id, "booked", 2500, "assigned");
  return { booking, ambulance, eta, route };
}

function buildRoute(patient, ambulance) {
  const p = patient && patient.location ? patient.location : { lat: 23.2325, lng: 87.0713 };
  const start = { lat: ambulance.lat, lng: ambulance.lng };
  const end = { lat: p.lat, lng: p.lng };
  const mid = { lat: (start.lat + end.lat) / 2 + 0.004, lng: (start.lng + end.lng) / 2 };
  return [start, mid, end];
}

function scheduleNext(bookingId, fromStatus, delay, toStatus) {
  if (timers.has(bookingId)) clearTimeout(timers.get(bookingId));
  const timer = setTimeout(() => {
    timers.delete(bookingId);
    const booking = db.findById("bookings", bookingId);
    if (!booking || booking.status === "cancelled") return;
    db.update("bookings", bookingId, { status: toStatus });
    const ambulance = db.findById("ambulances", booking.ambulanceId);
    const msg =
      toStatus === "assigned"
        ? `${ambulance.name} is now assigned to you. The driver is on the way to your location.`
        : toStatus === "on-the-way"
        ? `${ambulance.name} is on the way to you now. Estimated arrival in about ${booking.etaMinutes} minutes.`
        : `${ambulance.name} has arrived at your location.`;
    db.addNotification(booking.patientId, {
      type: "ambulance",
      title: "Ambulance status update",
      message: msg,
      link: "/ambulance",
    });
    if (toStatus === "on-the-way") {
      scheduleNext(bookingId, toStatus, booking.etaMinutes * 60000, "arrived");
    }
  }, delay);
  timers.set(bookingId, timer);
}

/** Cancel an active booking. */
function cancelBooking(bookingId, patientId) {
  const booking = db.findById("bookings", bookingId);
  if (!booking) {
    const err = new Error("Booking not found.");
    err.status = 404;
    throw err;
  }
  if (booking.patientId !== patientId) {
    const err = new Error("Not authorized.");
    err.status = 403;
    throw err;
  }
  if (booking.status === "cancelled" || booking.status === "arrived") return booking;
  if (timers.has(bookingId)) clearTimeout(timers.get(bookingId));
  db.update("bookings", bookingId, { status: "cancelled" });
  db.update("ambulances", booking.ambulanceId, { status: "available" });
  db.addNotification(patientId, {
    type: "ambulance",
    title: "Ambulance booking cancelled",
    message: "Your ambulance request has been cancelled.",
    link: "/ambulance",
  });
  return db.findById("bookings", bookingId);
}

/** Public list with ETA added. */
function listForPatient() {
  return db.all("ambulances").map((a) => ({
    ...a,
    etaMinutes: a.status === "available" ? computeEta(a.distanceKm) : null,
  }));
}

module.exports = { bookAmbulance, cancelBooking, listForPatient, computeEta };
