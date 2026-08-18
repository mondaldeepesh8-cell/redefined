import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { authService } from "../services";

const AuthContext = createContext(null);

/**
 * ResQRoute — session & role management.
 * Token lives in localStorage; the user profile is fetched from /api/auth/me.
 */
const DEFAULT_USER = {
  id: "u_ramesh",
  name: "Ramesh Mahato",
  phone: "+91 98765 43210",
  email: "patient@resqroute.in",
  role: "patient",
  age: 47,
  gender: "Male",
  bloodGroup: "B+",
  address: "Village Radhanagar, Bankura",
  location: { name: "Bankura", lat: 23.2325, lng: 87.0713 },
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => (typeof window !== "undefined" ? localStorage.getItem("rq_token") : null)
  );
  const [user, setUser] = useState(DEFAULT_USER);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) {
      setUser(DEFAULT_USER);
      setLoading(false);
      return;
    }
    let cancelled = false;
    authService
      .me()
      .then((u) => {
        if (!cancelled) setUser(u || DEFAULT_USER);
      })
      .catch(() => {
        if (!cancelled) {
          setUser(DEFAULT_USER);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const login = useCallback(async (email, password) => {
    const { token: t, user: u } = await authService.login(email, password);
    localStorage.setItem("rq_token", t);
    setToken(t);
    setUser(u);
    return u;
  }, []);

  const register = useCallback(async (data) => {
    const { token: t, user: u } = await authService.register(data);
    localStorage.setItem("rq_token", t);
    setToken(t);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("rq_token");
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const u = await authService.me();
    setUser(u);
    return u;
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
