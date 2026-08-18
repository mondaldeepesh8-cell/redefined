import React, { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useApp } from "../context/AppContext.jsx";
import Logo from "../components/common/Logo.jsx";
import { Button, Field } from "../components/common/UI.jsx";

export default function Auth({ mode }) {
  const [tab, setTab] = useState(mode === "register" ? "register" : "login");
  const [form, setForm] = useState({ name: "", phone: "", email: "", password: "", age: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login, register } = useAuth();
  const { toast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const go = (u) => {
    navigate(u.role === "doctor" ? "/doctor" : u.role === "admin" ? "/admin" : "/dashboard", {
      replace: true,
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (tab === "login") {
      if (!form.email || !form.password) {
        setError("Please enter your email and password.");
        return;
      }
      setBusy(true);
      try {
        const u = await login(form.email, form.password);
        toast(`Welcome back, ${u.name.split(" ")[0]}!`, "success");
        go(u);
      } catch (err) {
        setError(err.message);
      } finally {
        setBusy(false);
      }
    } else {
      if (!form.name || !form.phone || !form.email || !form.password) {
        setError("Please fill in all the required fields.");
        return;
      }
      setBusy(true);
      try {
        const u = await register(form);
        toast("Account created. Welcome to ResQRoute!", "success");
        go(u);
      } catch (err) {
        setError(err.message);
      } finally {
        setBusy(false);
      }
    }
  };

  const quick = async (email, password, label) => {
    setBusy(label);
    setError("");
    try {
      const u = await login(email, password);
      toast(`Logged in as ${label}`, "success");
      go(u);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <div style={{ textAlign: "center", marginBottom: 12 }}>
          <Logo size={52} withText />
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            className={`auth-tab ${tab === "login" ? "active" : ""}`}
            onClick={() => setTab("login")}
            role="tab"
            aria-selected={tab === "login"}
          >
            Login
          </button>
          <button
            className={`auth-tab ${tab === "register" ? "active" : ""}`}
            onClick={() => setTab("register")}
            role="tab"
            aria-selected={tab === "register"}
          >
            Register
          </button>
        </div>

        <form onSubmit={submit}>
          {tab === "register" && (
            <>
              <Field label="Full name">
                <input className="input" value={form.name} onChange={set("name")} placeholder="e.g. Ramesh Mahato" autoComplete="name" />
              </Field>
              <Field label="Phone number">
                <input className="input" type="tel" value={form.phone} onChange={set("phone")} placeholder="e.g. 98765 43210" autoComplete="tel" />
              </Field>
              <Field label="Age">
                <input className="input" type="number" min={1} max={120} value={form.age} onChange={set("age")} placeholder="e.g. 47" />
              </Field>
            </>
          )}
          <Field label="Email">
            <input className="input" type="email" value={form.email} onChange={set("email")} placeholder="you@example.com" autoComplete="email" />
          </Field>
          <Field label="Password">
            <input className="input" type="password" value={form.password} onChange={set("password")} placeholder="At least 6 characters" autoComplete={tab === "login" ? "current-password" : "new-password"} />
          </Field>

          {error && (
            <div className="banner banner-danger" role="alert">
              {error}
            </div>
          )}

          <Button type="submit" block size="lg" loading={busy}>
            {tab === "login" ? "Login" : "Create Account"}
          </Button>
        </form>

        <p className="small muted" style={{ marginTop: 12, textAlign: "center" }}>
          {tab === "login" ? (
            <>
              New to ResQRoute?{" "}
              <Link to="/register" onClick={() => setTab("register")}>
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link to="/login" onClick={() => setTab("login")}>
                Login
              </Link>
            </>
          )}
        </p>

        <div className="demo-creds">
          <strong>Demo accounts (hackathon)</strong>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button size="sm" variant="secondary" loading={busy === "Patient"} onClick={() => quick("patient@resqroute.in", "patient123", "Patient")}>
              Patient
            </Button>
            <Button size="sm" variant="secondary" loading={busy === "Doctor"} onClick={() => quick("doctor@resqroute.in", "doctor123", "Doctor")}>
              Doctor
            </Button>
            <Button size="sm" variant="secondary" loading={busy === "Admin"} onClick={() => quick("admin@resqroute.in", "admin123", "Admin")}>
              Hospital Admin
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
