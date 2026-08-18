/**
 * ResQRoute — shared utilities.
 */

/** Generate a short unique id. */
function genId(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

/** Wrap async route handlers so thrown errors reach the error middleware. */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/** Standard success response. */
function ok(res, data, message = "Success") {
  return res.json({ success: true, data, message });
}

/** Standard error response. */
function fail(res, status = 400, message = "Something went wrong.") {
  return res.status(status).json({ success: false, message });
}

/** Haversine distance in km between two lat/lng points. */
function distanceKm(aLat, aLng, bLat, bLng) {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) *
      Math.cos((bLat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function nowIso() {
  return new Date().toISOString();
}

/** Round to 1 decimal. */
function round1(n) {
  return Math.round(n * 10) / 10;
}

/** Friendly relative time, e.g. "2 min ago". */
function timeAgo(iso) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  return `${Math.floor(hrs / 24)} day(s) ago`;
}

module.exports = {
  genId,
  asyncHandler,
  ok,
  fail,
  distanceKm,
  todayStr,
  nowIso,
  round1,
  timeAgo,
};
