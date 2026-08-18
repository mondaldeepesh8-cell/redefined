# 🚑 ResQRoute — Healthcare, closer to you.

**Smart India Hackathon 2026 prototype** — a unified rural healthcare platform
that helps patients in low-connectivity areas find hospital beds, doctors and
ambulances **before travelling**, consult specialists over video, receive
digital prescriptions, track medicine adherence, and get safe AI triage
guidance — with a one-tap emergency flow.

> ⚠️ **All hospitals, doctors, ambulances and availability shown are DEMO DATA**
> for the hackathon. ResQRoute provides general health guidance only and is
> **not** a substitute for professional medical care.

---

## Architecture

The project is strictly split into two independent applications:

```
ResQRoute/
│
├── frontend/            # React 18 + Vite + React Router (JavaScript / JSX / CSS)
│   ├── public/
│   └── src/
│       ├── components/  # common, cards, navigation
│       ├── pages/       # Home, Dashboard, Hospitals, Doctors, Consultation,
│       │                # Ambulance, Medicines, AIAssistant, Emergency, Status,
│       │                # Records, Notifications, Admin, DoctorDashboard, Auth
│       ├── services/    # centralized REST API client (api.js + domain services)
│       ├── context/     # AuthContext (JWT + roles), AppContext (connectivity,
│       │                # Low Internet Mode, toasts, offline upload queue)
│       ├── routes/      # AppRoutes.jsx (protected, role-based routing)
│       └── utils/
│
├── backend/             # Node.js + Express + JWT (JavaScript)
│   └── src/
│       ├── controllers/ # auth, hospital, doctor, patient, ai
│       ├── routes/      # auth, hospital, doctor, patient, ai
│       ├── services/    # aiService (safe triage), ambulanceService (simulation)
│       ├── models/      # JSON-file-backed document store (MongoDB-style,
│       │                # swappable for a real database later)
│       ├── middleware/  # JWT verification, role authorization, error handling
│       ├── data/        # demoData.js (rural West Bengal — Bankura region)
│       └── utils/
│
├── src/app/             # Minimal Next.js host used by the platform preview
│                        # (gateway page + /api/health). NOT part of the product.
└── README.md
```

**Roles & dashboards**

| Role     | Login email              | Password  | Dashboard        |
| -------- | ------------------------ | --------- | ---------------- |
| Patient  | patient@resqroute.in     | patient123 | `/dashboard`    |
| Doctor   | doctor@resqroute.in      | doctor123 | `/doctor`       |
| Hospital | admin@resqroute.in       | admin123  | `/admin`        |

---

## Quick start (product)

```bash
# 1. Install (root postinstall also installs frontend/ and backend/)
npm install

# 2. Build the React frontend
npm run build            # → npm --prefix frontend run build (frontend/dist)

# 3. Start the backend — it serves the REST API AND the built app
npm start                # → node backend/src/server.js  (http://localhost:3000)
```

Open **http://localhost:3000** — you get the full ResQRoute app + API on one
origin (great for rural/low-bandwidth single-origin deployments).

### Development mode (hot reload)

```bash
cd backend  && npm run dev     # Express API on http://localhost:3000
cd frontend && npm run dev     # Vite dev server on http://localhost:5173
                               # (proxies /api → localhost:3000)
```

---

## Main demo flow (hackathon)

1. Patient opens ResQRoute → quick demo login (Patient).
2. Types "I have fever and cough for two days" into the AI search box.
3. ResQRoute AI Assistant asks a question, gives safe guidance and
   recommends a General Physician.
4. Patient checks **Available Hospital Beds** (before travelling) and books a
   **video consultation**.
5. Doctor starts the consultation and issues a **digital prescription**.
6. Prescription appears in **My Medicines**; patient sets **reminders** and
   tracks **adherence (75% demo)**.
7. If an emergency happens: red **EMERGENCY** button → nearest ambulance with
   route & ETA → request → **Booked → Assigned → On the Way → Arrived**.
8. Patient reaches a hospital that confirmed availability — no wasted travel.

## Feature checklist

- ✅ Available hospital beds (general / ICU / emergency) with filters, map,
  "Get Directions", bed requests — marked as demo availability info
- ✅ Doctor discovery + filters + appointment booking (video/audio)
- ✅ Rural video consultation room (audio-first in Low Internet Mode)
- ✅ Smart ambulance: book, live-style map with route, ETA, call driver, status
- ✅ Digital prescriptions → My Medicines + reminders + adherence
- ✅ AI health assistant (safe triage, no diagnosis/prescribing, emergency
  escalation) — backend-only structure for a real AI API later
- ✅ Emergency screen (extremely simple, location share, nearest services)
- ✅ My Status (appointment, ambulance, bed request, adherence, next consult)
- ✅ Health records (view / upload / download, privacy messaging)
- ✅ **Low Internet Mode** — offline detection, reduced data, queued uploads
- ✅ Admin dashboard (beds, doctors, ambulances, bed/emergency requests)
- ✅ Doctor dashboard (appointments, consultations, prescriptions, records)
- ✅ JWT auth, role-based authorization, protected routes
- ✅ Notifications center, loading/empty/error states, accessibility-first UI

## API overview

`POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me`
`GET /api/hospitals` · `GET /api/hospitals/:id` · `POST /api/hospitals/:id/request-bed`
`GET /api/doctors` · `GET /api/doctors/:id`
`GET|POST /api/appointments` · `PATCH /api/appointments/:id/cancel`
`GET /api/consultations` · `GET /api/prescriptions` · `GET /api/medicines`
`GET|POST /api/reminders` · `PATCH|DELETE /api/reminders/:id` · `POST /api/reminders/:id/confirm`
`GET|POST /api/records` · `GET /api/notifications` · `POST /api/notifications/read-all`
`GET /api/emergency/nearest` · `POST /api/emergency/request`
`GET /api/ambulances` · `POST /api/ambulances/book` · `GET /api/ambulances/booking/:id`
`POST /api/ai/chat`
`GET /api/status` · Admin: `GET /api/hospitals/admin/stats`, bed/doctor/ambulance updates

## Environment

Copy `backend/.env.example` → `backend/.env` to override `PORT`, `JWT_SECRET`,
`JWT_EXPIRES`. Frontend reads `VITE_API_URL` (defaults to `/api`, same origin).

## Disclaimer

Demo data only. Not medical advice. In a real emergency, contact local
emergency services immediately.
