/**
 * ResQRoute — doctor routes: public discovery + protected doctor dashboard.
 */
const express = require("express");
const ctrl = require("../controllers/doctorController");
const { verifyToken, requireRole } = require("../middleware");
const { asyncHandler } = require("../utils");

const publicRouter = express.Router();
const doctorRouter = express.Router();

// Public discovery
publicRouter.get("/", asyncHandler(ctrl.listDoctors));
publicRouter.get("/:id", asyncHandler(ctrl.getDoctor));

// Doctor dashboard (role: doctor)
doctorRouter.use(verifyToken, requireRole("doctor"));
doctorRouter.get("/appointments", asyncHandler(ctrl.doctorAppointments));
doctorRouter.get("/summary", asyncHandler(ctrl.todaySummary));
doctorRouter.patch("/availability", asyncHandler(ctrl.updateAvailability));
doctorRouter.post("/consultations", asyncHandler(ctrl.startConsultation));
doctorRouter.post("/consultations/:id/prescription", asyncHandler(ctrl.issuePrescription));
doctorRouter.get("/records", asyncHandler(ctrl.doctorRecords));

module.exports = { publicRouter, doctorRouter };
