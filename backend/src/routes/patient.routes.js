/**
 * ResQRoute — patient routes: appointments, consultations, prescriptions,
 * medicines, reminders, records, notifications, emergency, ambulances, status.
 */
const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/patientController");
const { verifyToken, requireRole } = require("../middleware");
const { asyncHandler } = require("../utils");

router.use(verifyToken, requireRole("patient"));

// Appointments
router.get("/appointments", asyncHandler(ctrl.listAppointments));
router.post("/appointments", asyncHandler(ctrl.createAppointment));
router.patch("/appointments/:id/cancel", asyncHandler(ctrl.cancelAppointment));

// Consultations & prescriptions & medicines
router.get("/consultations", asyncHandler(ctrl.listConsultations));
router.get("/prescriptions", asyncHandler(ctrl.listPrescriptions));
router.get("/medicines", asyncHandler(ctrl.listMedicines));

// Reminders
router.get("/reminders", asyncHandler(ctrl.listReminders));
router.post("/reminders", asyncHandler(ctrl.createReminder));
router.patch("/reminders/:id", asyncHandler(ctrl.updateReminder));
router.delete("/reminders/:id", asyncHandler(ctrl.deleteReminder));
router.post("/reminders/:id/confirm", asyncHandler(ctrl.confirmDose));

// Records
router.get("/records", asyncHandler(ctrl.listRecords));
router.post("/records", asyncHandler(ctrl.uploadRecord));

// Notifications
router.get("/notifications", asyncHandler(ctrl.listNotifications));
router.post("/notifications/read-all", asyncHandler(ctrl.markAllRead));
router.post("/notifications/:id/read", asyncHandler(ctrl.markRead));

// Emergency
router.get("/emergency/nearest", asyncHandler(ctrl.nearestEmergency));
router.post("/emergency/request", asyncHandler(ctrl.raiseEmergency));

// Ambulances
router.get("/ambulances", asyncHandler(ctrl.listAmbulances));
router.post("/ambulances/book", asyncHandler(ctrl.bookAmbulance));
router.get("/ambulances/booking/:id", asyncHandler(ctrl.getBooking));
router.post("/ambulances/booking/:id/cancel", asyncHandler(ctrl.cancelBooking));

// Status summary
router.get("/status", asyncHandler(ctrl.patientStatus));

module.exports = router;
