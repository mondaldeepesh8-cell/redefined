/**
 * ResQRoute — formatting & display helpers.
 */

export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

export function timeAgo(iso) {
  if (!iso) return "";
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  return `${Math.floor(hrs / 24)} day(s) ago`;
}

export function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const datePart = iso.slice(0, 10);
  const [y, m, day] = datePart.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${day} ${months[(m || 1) - 1]} ${y}`;
}

export function formatDateTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  let h = d.getHours();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${formatDate(iso.slice(0, 10))}, ${h}:${String(d.getMinutes()).padStart(2, "0")} ${ampm}`;
}

export function initials(name) {
  return (name || "?")
    .replace("Dr. ", "")
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** Status → { label, tone } mapping for badges. */
export function statusMeta(status) {
  const map = {
    available: { label: "Available", tone: "success" },
    unavailable: { label: "Unavailable", tone: "danger" },
    "on-mission": { label: "On Mission", tone: "warning" },
    maintenance: { label: "Maintenance", tone: "neutral" },
    pending: { label: "Pending", tone: "warning" },
    confirmed: { label: "Confirmed", tone: "success" },
    cancelled: { label: "Cancelled", tone: "neutral" },
    completed: { label: "Completed", tone: "success" },
    "in-progress": { label: "In Progress", tone: "info" },
    booked: { label: "Booked", tone: "info" },
    assigned: { label: "Assigned", tone: "info" },
    "on-the-way": { label: "On the Way", tone: "warning" },
    arrived: { label: "Arrived", tone: "success" },
    taken: { label: "Taken", tone: "success" },
    missed: { label: "Missed", tone: "danger" },
    upcoming: { label: "Upcoming", tone: "neutral" },
    resolved: { label: "Resolved", tone: "success" },
    declined: { label: "Declined", tone: "danger" },
    open: { label: "Open", tone: "success" },
    closed: { label: "Closed", tone: "neutral" },
    active: { label: "Active", tone: "success" },
  };
  return map[status] || { label: status || "—", tone: "neutral" };
}

export function bedTone(available, total) {
  if (available > 3) return "ok";
  if (available > 0) return "low";
  return "none";
}

/** Reading time estimate for AI replies. */
export function readingSeconds(text) {
  return Math.max(3, Math.round((text || "").split(" ").length / 3));
}

/** Haversine distance in km between two coordinate points. */
export function distanceKm(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/** Estimated ETA in minutes based on distance. */
export function estimateEtaMinutes(distKm) {
  if (!distKm || distKm <= 0) return 5;
  // Assume avg 30 km/h in mixed rural/urban traffic + 3 min dispatch overhead
  return Math.max(3, Math.round(distKm * 2 + 3));
}

