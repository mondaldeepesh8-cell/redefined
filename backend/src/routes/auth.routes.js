/**
 * ResQRoute — auth routes.
 */
const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/authController");
const { verifyToken } = require("../middleware");
const { asyncHandler } = require("../utils");

router.post("/register", asyncHandler(ctrl.register));
router.post("/login", asyncHandler(ctrl.login));
router.get("/me", verifyToken, asyncHandler(ctrl.me));

module.exports = router;
