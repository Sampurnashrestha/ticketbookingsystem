import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import AuthPage from "../pages/AuthPage.jsx";
import AdminBookings from "./AdminBookings.jsx";
import AdminBuses from "./AdminBuses.jsx";
import AdminDashboard from "./AdminDashboard.jsx";
import AdminRoutes from "./AdminRoutes.jsx";
import AdminUsers from "./AdminUsers.jsx";
import Logo from "../components/Logo.jsx";

export default function AdminApp({ auth, refreshAuth, navigate, logout }) {
  const [section, setSection] = useState("dashboard");

  if (!auth.is_admin) {
    return <AdminLogin refreshAuth={refreshAuth} navigate={navigate} />;
  }

  const tabs = [
    ["dashboard", "Dashboard"],
    ["users", "Users"],
    ["buses", "Buses"],
    ["routes", "Routes"],
    ["bookings", "Bookings"],
  ];

  return (
    <div className="flex min-h-screen bg-white text-black">
      <aside className="fixed inset-y-0 left-0 z-30 w-72 border-r border-black bg-black p-5 text-white">
        <button onClick={() => navigate("/")} className="mb-8 flex items-center gap-3">
          <Logo className="h-12 w-auto" dark />
          <span>
            <span className="block text-xs font-bold uppercase tracking-wide text-zinc-400">Admin Console</span>
          </span>
        </button>
        <nav className="space-y-1">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSection(key)}
              className={`w-full rounded-md border px-4 py-3 text-left text-sm font-bold transition ${section === key ? "border-white bg-white text-black" : "border-transparent text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900 hover:text-white"}`}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="absolute bottom-20 left-5 right-5 rounded-md border border-zinc-800 bg-zinc-950 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">Signed in as</p>
          <p className="mt-1 truncate text-sm font-black">{auth.admin_email}</p>
        </div>
        <button onClick={logout} className="absolute bottom-5 left-5 right-5 rounded-md border border-white bg-white px-4 py-3 text-sm font-black text-black transition hover:bg-zinc-200">
          Logout
        </button>
      </aside>
      <main className="ml-72 min-h-screen flex-1 bg-zinc-50 p-8">
        <AnimatePresence mode="wait">
          <motion.div key={section} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            {section === "dashboard" && <AdminDashboard />}
            {section === "users" && <AdminUsers />}
            {section === "buses" && <AdminBuses />}
            {section === "routes" && <AdminRoutes />}
            {section === "bookings" && <AdminBookings />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function AdminLogin({ refreshAuth, navigate }) {
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <AuthPage mode="login" refreshAuth={refreshAuth} navigate={navigate} admin />
    </div>
  );
}
