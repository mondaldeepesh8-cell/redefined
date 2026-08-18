/**
 * ResQRoute — hospital routes (public + admin management).
 */
const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/hospitalController");
const { verifyToken, requireRole } = require("../middleware");
const { asyncHandler } = require("../utils");

// Admin
router.get("/admin/stats", verifyToken, requireRole("admin"), asyncHandler(ctrl.adminStats));
router.get("/admin/bed-requests", verifyToken, requireRole("admin"), asyncHandler(ctrl.listBedRequests));
router.patch("/admin/bed-requests/:id", verifyToken, requireRole("admin"), asyncHandler(ctrl.updateBedRequest));
router.patch("/admin/ambulances/:id", verifyToken, requireRole("admin"), asyncHandler(ctrl.adminUpdateAmbulance));
router.patch("/admin/doctors/:id", verifyToken, requireRole("admin"), asyncHandler(ctrl.adminUpdateDoctor));

// Public
router.get("/", asyncHandler(ctrl.listHospitals));
router.get("/:id", asyncHandler(ctrl.getHospital));

// Patient
router.post("/:id/request-bed", verifyToken, requireRole("patient"), asyncHandler(ctrl.requestBed));

// Admin bed management
router.patch("/:id/beds", verifyToken, requireRole("admin"), asyncHandler(ctrl.updateBeds));

module.exports = router;
