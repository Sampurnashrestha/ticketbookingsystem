import { publicNav } from "../constants";
import Logo from "./Logo.jsx";

export default function Footer({ navigate }) {
  return (
    <footer className="border-t border-slate-200 bg-[#0f172a] text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.2fr_0.8fr_0.9fr]">
        <div>
          <button onClick={() => navigate("/")} className="flex items-center gap-3">
            <Logo className="h-12 w-auto" dark />
          </button>
          <p className="mt-4 max-w-md leading-7 text-slate-300">
            A focused bus ticket booking and management system for routes, schedules, passenger profiles, and admin operations.
          </p>
        </div>

        <div>
          <p className="text-sm font-black uppercase tracking-wide text-blue-300">Explore</p>
          <div className="mt-4 grid gap-2">
            {publicNav.map(([label, href]) => (
              <button key={href} onClick={() => navigate(href)} className="w-fit rounded-md py-1 text-left text-sm font-bold text-slate-300 transition hover:text-white">
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-sm font-black uppercase tracking-wide text-blue-300">Support</p>
          <div className="mt-4 space-y-3 text-sm text-slate-300">
            <p>
              Kathmandu to Pokhara, Chitwan, Butwal, Lumbini, Dharan, and more.
            </p>
            <p>
              Support: ticketgo@example.com
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl justify-center px-4 py-4 text-center text-sm text-slate-400 sm:px-6">
          <p>TicketGo bus ticket booking system.</p>
        </div>
      </div>
    </footer>
  );
}
