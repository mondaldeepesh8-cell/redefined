import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { notificationService } from "../services";

const AppContext = createContext(null);

const QUEUE_KEY = "rq_upload_queue";

/**
 * ResQRoute — app-wide state.
 * - online/offline detection (browser connectivity APIs)
 * - Low Internet Mode (a core ResQRoute feature for rural users)
 * - toasts, notification badge, offline upload queue
 */
export function AppProvider({ children }) {
  const [online, setOnline] = useState(
    () => (typeof navigator !== "undefined" ? navigator.onLine : true)
  );
  const [lowInternet, setLowInternet] = useState(
    () => (typeof window !== "undefined" ? localStorage.getItem("rq_low") === "1" : false)
  );
  const [toasts, setToasts] = useState([]);
  const [notifCount, setNotifCount] = useState(0);

  const DEFAULT_LOCATION = {
    lat: 23.2325,
    lng: 87.0713,
    name: "Bankura, West Bengal",
    isGPS: false,
  };

  const [location, setLocation] = useState(() => {
    try {
      const saved = localStorage.getItem("rq_user_loc");
      return saved ? JSON.parse(saved) : DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });
  const [locationLoading, setLocationLoading] = useState(false);

  const fetchCurrentLocation = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast("Geolocation is not supported by your browser.", "error");
      return;
    }
    setLocationLoading(true);
    toast("📡 Fetching your current location…", "info");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        let placeName = `${lat.toFixed(3)}°N, ${lng.toFixed(3)}°E`;

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
            { headers: { "Accept-Language": "en" } }
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data.address || {};
            const locality =
              addr.suburb ||
              addr.neighbourhood ||
              addr.village ||
              addr.town ||
              addr.city ||
              addr.county ||
              addr.state_district ||
              "Your Location";
            const state = addr.state || "";
            placeName = state ? `${locality}, ${state}` : locality;
          }
        } catch {
          /* fallback to coordinates */
        }

        const newLoc = { lat, lng, name: placeName, isGPS: true };
        setLocation(newLoc);
        try {
          localStorage.setItem("rq_user_loc", JSON.stringify(newLoc));
        } catch {}
        setLocationLoading(false);
        toast(`📍 Location updated: ${placeName}`, "success");
      },
      (err) => {
        setLocationLoading(false);
        let msg = "Could not fetch location. Please check browser permissions.";
        if (err.code === 1) msg = "Location permission denied by browser.";
        toast(msg, "error");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [toast]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("rq_low", lowInternet ? "1" : "0");
  }, [lowInternet]);

  const toast = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  /** Queue an action (e.g. report upload) until connectivity returns. */
  const queueAction = useCallback((payload) => {
    try {
      const q = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
      q.push({ ...payload, queuedAt: Date.now() });
      localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
    } catch (e) {
      /* storage unavailable */
    }
  }, []);

  /** Flush the queue when online & not in low-internet mode. */
  const flushQueue = useCallback(async () => {
    try {
      const q = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
      if (!q.length) return;
      const { recordService } = await import("../services");
      const remaining = [];
      let sent = 0;
      for (const item of q) {
        try {
          await recordService.upload(item.payload);
          sent += 1;
        } catch (e) {
          remaining.push(item);
        }
      }
      localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
      if (sent > 0) toast(`${sent} queued report(s) uploaded.`, "success");
    } catch (e) {
      /* ignore */
    }
  }, [toast]);

  useEffect(() => {
    if (online && !lowInternet) flushQueue();
  }, [online, lowInternet, flushQueue]);

  const refreshNotifs = useCallback(async () => {
    try {
      const list = await notificationService.list();
      setNotifCount(list.filter((n) => !n.read).length);
    } catch (e) {
      /* not logged in */
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && localStorage.getItem("rq_token")) {
      refreshNotifs();
    }
  }, [refreshNotifs]);

  return (
    <AppContext.Provider
      value={{
        online,
        lowInternet,
        setLowInternet,
        toast,
        toasts,
        notifCount,
        refreshNotifs,
        queueAction,
        location,
        setLocation,
        locationLoading,
        fetchCurrentLocation,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
