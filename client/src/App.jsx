import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "./api";
import AdminApp from "./admin/AdminApp.jsx";
import Footer from "./components/Footer.jsx";
import Navbar from "./components/Navbar.jsx";
import AboutPage from "./pages/AboutPage.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import BusesPage from "./pages/BusesPage.jsx";
import ContactPage from "./pages/ContactPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import RoutesPage from "./pages/RoutesPage.jsx";

const publicPaths = ["/", "/routes", "/buses", "/about", "/contact", "/login", "/signup", "/profile"];

function currentLocation() {
  return {
    pathname: window.location.pathname,
    search: window.location.search,
  };
}

export default function App() {
  const [location, setLocation] = useState(currentLocation);
  const [auth, setAuth] = useState({ user: null, is_admin: false, admin_email: null });

  useEffect(() => {
    const onPop = () => setLocation(currentLocation());
    window.addEventListener("popstate", onPop);
    api.get("/me").then(({ data }) => setAuth(data)).catch(() => {});
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = (nextPath) => {
    window.history.pushState({}, "", nextPath);
    setLocation(currentLocation());
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const refreshAuth = async () => {
    const { data } = await api.get("/me");
    setAuth(data);
    return data;
  };

  const logout = async () => {
    await api.post("/logout");
    setAuth({ user: null, is_admin: false, admin_email: null });
    navigate("/");
  };

  const isAdminPage = location.pathname.startsWith("/admin");

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-950">
      {isAdminPage ? (
        <AdminApp auth={auth} refreshAuth={refreshAuth} navigate={navigate} logout={logout} />
      ) : (
        <PublicApp
          location={location}
          auth={auth}
          navigate={navigate}
          refreshAuth={refreshAuth}
          logout={logout}
        />
      )}
    </div>
  );
}

function PublicApp({ location, auth, navigate, refreshAuth, logout }) {
  const path = location.pathname;
  const routeKey = `${location.pathname}${location.search}`;

  return (
    <>
      <Navbar auth={auth} navigate={navigate} logout={logout} />
      <AnimatePresence mode="wait">
        <motion.main
          key={routeKey}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.16 }}
        >
          {path === "/" && <HomePage navigate={navigate} />}
          {path === "/routes" && <RoutesPage navigate={navigate} />}
          {path === "/buses" && <BusesPage auth={auth} navigate={navigate} />}
          {path === "/about" && <AboutPage />}
          {path === "/contact" && <ContactPage />}
          {path === "/login" && <AuthPage mode="login" navigate={navigate} refreshAuth={refreshAuth} />}
          {path === "/signup" && <AuthPage mode="signup" navigate={navigate} refreshAuth={refreshAuth} />}
          {path === "/profile" && <ProfilePage auth={auth} navigate={navigate} refreshAuth={refreshAuth} />}
          {!publicPaths.includes(path) && <HomePage navigate={navigate} />}
        </motion.main>
      </AnimatePresence>
      <Footer navigate={navigate} />
    </>
  );
}
