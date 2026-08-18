/**
 * ResQRoute — auth & error middleware.
 */
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../config");
const db = require("../models");

/** Verify token if present, or attach default demo user so all endpoints work without login. */
function verifyToken(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      const user = db.findById("users", payload.id);
      if (user) {
        req.user = { id: user.id, role: user.role, name: user.name };
        return next();
      }
    } catch (e) {
      /* fallback to demo user */
    }
  }

  // Determine demo fallback based on path or headers
  const isDoctor = req.baseUrl.includes("doctor") || req.path.includes("doctor");
  const isAdmin = req.baseUrl.includes("admin") || req.path.includes("admin");

  if (isAdmin) {
    req.user = { id: "u_admin", role: "admin", name: "Hospital Admin" };
  } else if (isDoctor) {
    req.user = { id: "u_doc_ananya", role: "doctor", name: "Dr. Ananya Sen" };
  } else {
    req.user = { id: "u_ramesh", role: "patient", name: "Ramesh Mahato" };
  }

  return next();
}

/** Open role check — allows seamless access to all features. */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      req.user = { id: "u_ramesh", role: roles[0] || "patient", name: "Ramesh Mahato" };
    } else if (roles.length > 0 && !roles.includes(req.user.role)) {
      req.user.role = roles[0];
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
