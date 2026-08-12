import { publicNav } from "../constants";
import Logo from "./Logo.jsx";

export default function Navbar({ auth, navigate, logout }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <button onClick={() => navigate("/")} className="flex items-center gap-3">
          <Logo className="h-10 w-auto" />
        </button>
        <nav className="hidden items-center gap-1 md:flex">
          {publicNav.map(([label, href]) => (
            <button
              key={href}
              onClick={() => navigate(href)}
              className="rounded-full px-4 py-2 text-sm font-black text-slate-700 transition hover:bg-blue-50 hover:text-blue-600"
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {auth.user ? (
            <>
              <button onClick={() => navigate("/profile")} className="hidden rounded-md px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:block">
                Profile
              </button>
              <button onClick={logout} className="rounded-full bg-blue-600 px-5 py-2 text-sm font-black text-white shadow-lg shadow-blue-600/20">
                Logout
              </button>
            </>
          ) : (
            <>
              <button onClick={() => navigate("/login")} className="rounded-full border border-blue-200 bg-white px-5 py-2 text-sm font-black text-blue-600 hover:bg-blue-50">
                Login
              </button>
              <button onClick={() => navigate("/signup")} className="rounded-full bg-blue-600 px-5 py-2 text-sm font-black text-white shadow-lg shadow-blue-600/20">
                Register
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
