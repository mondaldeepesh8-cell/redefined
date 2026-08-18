/**
 * ResQRoute — auth controller: register, login, session.
 */
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const db = require("../models");
const config = require("../config");
const { ok, fail, asyncHandler } = require("../utils");

function sign(user) {
  return jwt.sign({ id: user.id, role: user.role }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES,
  });
}

/** POST /api/auth/register — public patient registration. */
exports.register = asyncHandler(async (req, res) => {
  const { name, phone, email, password, age, gender, bloodGroup, address, locationName } = req.body || {};
  if (!name || !phone || !email || !password) {
    return fail(res, 400, "Please fill in your name, phone, email and password.");
  }
  if (String(password).length < 6) {
    return fail(res, 400, "Password must be at least 6 characters.");
  }
  if (db.findOne("users", (u) => u.email.toLowerCase() === String(email).toLowerCase())) {
    return fail(res, 409, "An account with this email already exists. Please log in.");
  }
  const user = db.insert("users", {
    name,
    phone,
    email,
    password: bcrypt.hashSync(String(password), 10),
    role: "patient",
    age: age ? Number(age) : null,
    gender: gender || "",
    bloodGroup: bloodGroup || "",
    address: address || "",
    location: { name: locationName || "Bankura", lat: 23.2325, lng: 87.0713 },
    emergencyContact: null,
  });
  db.addNotification(user.id, {
    type: "system",
    title: "Welcome to ResQRoute",
    message: "Your account is ready. ResQRoute helps you find care close to home.",
    link: "/dashboard",
  });
  return ok(res, { token: sign(user), user: db.sanitizeUser(user) }, "Account created successfully.");
});

/** POST /api/auth/login — all roles. */
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return fail(res, 400, "Please enter your email and password.");
  }
  const user = db.findOne("users", (u) => u.email.toLowerCase() === String(email).toLowerCase());
  if (!user || !bcrypt.compareSync(String(password), user.password)) {
    return fail(res, 401, "Invalid email or password. Please try again.");
  }
  return ok(res, { token: sign(user), user: db.sanitizeUser(user) }, "Logged in successfully.");
});

/** GET /api/auth/me — current session. */
exports.me = asyncHandler(async (req, res) => {
  const user = db.userById(req.user.id);
  if (!user) return fail(res, 404, "User not found.");
  return ok(res, db.sanitizeUser(user));
});
