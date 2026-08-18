/**
 * ResQRoute — domain service modules.
 * Thin, reusable wrappers around the centralized api client.
 */
import { api } from "./api.js";

function qs(params) {
  const s = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") s.set(k, v);
  });
  const str = s.toString();
  return str ? `?${str}` : "";
}

export const authService = {
  register: (data) => api.post("/auth/register", data),
  login: (email, password) => api.post("/auth/login", { email, password }),
  me: () => api.get("/auth/me"),
};

export const hospitalService = {
  list: (params) => api.get(`/hospitals${qs(params)}`),
  get: (id) => api.get(`/hospitals/${id}`),
  requestBed: (id, bedType) => api.post(`/hospitals/${id}/request-bed`, { bedType }),
};

export const doctorService = {
  list: (params) => api.get(`/doctors${qs(params)}`),
  get: (id) => api.get(`/doctors/${id}`),
  myAppointments: () => api.get("/doctor/appointments"),
  mySummary: () => api.get("/doctor/summary"),
  updateAvailability: (available) => api.patch("/doctor/availability", { available }),
  startConsultation: (appointmentId, mode) =>
    api.post("/doctor/consultations", { appointmentId, mode }),
  issuePrescription: (id, data) =>
    api.post(`/doctor/consultations/${id}/prescription`, data),
  records: () => api.get("/doctor/records"),
};

export const appointmentService = {
  list: () => api.get("/appointments"),
  create: (data) => api.post("/appointments", data),
  cancel: (id) => api.patch(`/appointments/${id}/cancel`),
};

export const consultationService = {
  list: () => api.get("/consultations"),
};

export const medicineService = {
  list: () => api.get("/medicines"),
  prescriptions: () => api.get("/prescriptions"),
};

export const reminderService = {
  list: () => api.get("/reminders"),
  create: (data) => api.post("/reminders", data),
  update: (id, data) => api.patch(`/reminders/${id}`, data),
  remove: (id) => api.del(`/reminders/${id}`),
  confirm: (id, day, time) => api.post(`/reminders/${id}/confirm`, { day, time }),
};

export const recordService = {
  list: () => api.get("/records"),
  upload: (data) => api.post("/records", data),
};

export const notificationService = {
  list: () => api.get("/notifications"),
  markRead: (id) => api.post(`/notifications/${id}/read`),
  markAllRead: () => api.post("/notifications/read-all"),
};

export const ambulanceService = {
  list: () => api.get("/ambulances"),
  book: (ambulanceId, destination) => api.post("/ambulances/book", { ambulanceId, destination }),
  booking: (id) => api.get(`/ambulances/booking/${id}`),
  cancel: (id) => api.post(`/ambulances/booking/${id}/cancel`),
};

export const emergencyService = {
  nearest: () => api.get("/emergency/nearest"),
  request: (type, location) => api.post("/emergency/request", { type, location }),
};

export const aiService = {
  chat: (message) => api.post("/ai/chat", { message }),
};

export const statusService = {
  get: () => api.get("/status"),
};

export const adminService = {
  stats: () => api.get("/hospitals/admin/stats"),
  updateBeds: (id, bedType, change) => api.patch(`/hospitals/${id}/beds`, { bedType, change }),
  bedRequests: () => api.get("/hospitals/admin/bed-requests"),
  updateBedRequest: (id, status) => api.patch(`/hospitals/admin/bed-requests/${id}`, { status }),
  updateAmbulance: (id, status) => api.patch(`/hospitals/admin/ambulances/${id}`, { status }),
  updateDoctor: (id, available) => api.patch(`/hospitals/admin/doctors/${id}`, { available }),
};
