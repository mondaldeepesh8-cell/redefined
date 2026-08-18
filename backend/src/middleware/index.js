/**
 * ResQRoute — auth & error middleware.
 */
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../config");
const db = require("../models");

/** Verify the Bearer token and attach req.user. */
function verifyToken(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "Please log in to continue." });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.findById("users", payload.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Your session has expired. Please log in again.",
      });
    }
    req.user = { id: user.id, role: user.role, name: user.name };
    return next();
  } catch (e) {
    return res.status(401).json({
      success: false,
      message: "Your session has expired. Please log in again.",
    });
  }
}

/** Restrict access to specific roles. */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this.",
      });
    }
    return next();
  };
}

/** 404 fallback. */
function notFound(req, res) {
  return res.status(404).json({
    success: false,
    message: "We could not find what you were looking for.",
  });
}

/** Central error handler — never leak stack traces to users. */
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) {
    console.error("[ResQRoute error]", err);
  }
  return res.status(status).json({
    success: false,
    message:
      status >= 500
        ? "Something went wrong on our side. Please try again."
        : err.message || "Something went wrong.",
  });
}

module.exports = { verifyToken, requireRole, notFound, errorHandler };
