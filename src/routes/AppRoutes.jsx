import React from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";

import Dashboard from "../pages/Dashboard.jsx";
import Hospitals from "../pages/Hospitals.jsx";
import Doctors from "../pages/Doctors.jsx";
import Consultation from "../pages/Consultation.jsx";
import Ambulance from "../pages/Ambulance.jsx";
import Medicines from "../pages/Medicines.jsx";
import AIAssistant from "../pages/AIAssistant.jsx";
import Emergency from "../pages/Emergency.jsx";
import Status from "../pages/Status.jsx";
import Records from "../pages/Records.jsx";
import Notifications from "../pages/Notifications.jsx";
import Admin from "../pages/Admin.jsx";
import DoctorDashboard from "../pages/DoctorDashboard.jsx";

import { Header, Sidebar, BottomNav } from "../components/navigation/Navigation.jsx";
import { EmergencyButton, Toasts, LowInternetBanner } from "../components/common/UI.jsx";

/** Main app layout: header + sidebar (desktop) + bottom nav (mobile). */
function AppLayout() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-area">
        <Header />
        <main className="main-content">
          <Outlet />
        </main>
      </div>
      <BottomNav />
      <EmergencyButton />
      <LowInternetBanner />
      <Toasts />
    </div>
  );
}

/**
 * ResQRoute — route table.
 * All routes are open and land directly on the app with no login barriers.
 */
export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Direct Landing: Home Dashboard */}
        <Route path="/" element={<Dashboard />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/hospitals" element={<Hospitals />} />
        <Route path="/doctors" element={<Doctors />} />
        <Route path="/consultation" element={<Consultation />} />
        <Route path="/ambulance" element={<Ambulance />} />
        <Route path="/medicines" element={<Medicines />} />
        <Route path="/ai-assistant" element={<AIAssistant />} />
        <Route path="/emergency" element={<Emergency />} />
        <Route path="/status" element={<Status />} />
        <Route path="/records" element={<Records />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/doctor" element={<DoctorDashboard />} />
        <Route path="/admin" element={<Admin />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

