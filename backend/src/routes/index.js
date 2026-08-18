/**
 * ResQRoute — API route aggregator.
 */
const express = require("express");
const router = express.Router();

router.use("/auth", require("./auth.routes"));
router.use("/hospitals", require("./hospital.routes"));
router.use("/doctors", require("./doctor.routes").publicRouter);
router.use("/doctor", require("./doctor.routes").doctorRouter);
router.use("/ai", require("./ai.routes"));
router.use("/", require("./patient.routes")); // patient + ambulance + emergency + status

module.exports = router;
