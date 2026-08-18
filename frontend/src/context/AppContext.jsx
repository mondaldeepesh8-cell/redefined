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
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
