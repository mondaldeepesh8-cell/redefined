/**
 * ResQRoute — AI assistant routes.
 */
const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/aiController");
const { verifyToken } = require("../middleware");
const { asyncHandler } = require("../utils");

router.post("/chat", verifyToken, asyncHandler(ctrl.chat));

module.exports = router;
