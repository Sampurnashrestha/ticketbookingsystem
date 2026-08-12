import { useState } from "react";
import { api } from "../api";
import { Field } from "../components/FormControls.jsx";
import PageShell from "../components/PageShell.jsx";

export default function AuthPage({ mode, navigate, refreshAuth, admin = false }) {
  const isSignup = mode === "signup";
  const [form, setForm] = useState({ fullname: "", email: "", password: "", confirm_password: "" });
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      if (isSignup) {
        await api.post("/register", form);
      } else {
        const { data } = await api.post("/login", form);
        if (data.is_admin) {
          await refreshAuth();
          navigate("/admin");
          return;
        }
      }
      await refreshAuth();
      const returnPath = window.sessionStorage.getItem("ticketgo_after_login");
      if (!isSignup && returnPath) {
        window.sessionStorage.removeItem("ticketgo_after_login");
        navigate(returnPath);
        return;
      }
      navigate(isSignup ? "/profile" : "/");
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong.");
    }
  };

  return (
    <PageShell
      title={admin ? "Admin login" : isSignup ? "Create account" : "Login"}
      subtitle={admin ? "Use admin@gmail.com and password123 to open the dashboard." : isSignup ? "Start managing your bookings." : "Access your TicketGo account."}
      showHero={!admin}
    >
      <form onSubmit={submit} className="mx-auto grid max-w-md gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        {isSignup && <Field label="Full name" value={form.fullname} onChange={(value) => setForm({ ...form, fullname: value })} />}
        <Field label="Email" type="email" value={form.email} onChange={(value) => setForm({ ...form, email: value })} />
        <Field label="Password" type="password" value={form.password} onChange={(value) => setForm({ ...form, password: value })} />
        {isSignup && <Field label="Confirm password" type="password" value={form.confirm_password} onChange={(value) => setForm({ ...form, confirm_password: value })} />}
        {error && <p className="rounded-md bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
        <button className="rounded-lg bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700">{isSignup ? "Sign up" : "Login"}</button>
        <button type="button" onClick={() => navigate(isSignup ? "/login" : "/signup")} className="text-sm font-bold text-blue-600">
          {isSignup ? "Already have an account?" : "Need an account?"}
        </button>
      </form>
    </PageShell>
  );
}
