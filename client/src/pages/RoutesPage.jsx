import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { api } from "../api";
import EmptyState from "../components/EmptyState.jsx";
import PageShell from "../components/PageShell.jsx";

export default function RoutesPage({ navigate }) {
  const [routes, setRoutes] = useState([]);
  useEffect(() => {
    api.get("/routes").then(({ data }) => setRoutes(data.routes || [])).catch(() => setRoutes([]));
  }, []);

  return (
    <PageShell title="Routes" subtitle="Browse available city pairs and jump into booking.">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {routes.map((route) => (
          <motion.div
            whileHover={{ y: -4 }}
            key={route.id}
            className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
          >
            {route.image_url ? (
              <img src={route.image_url} alt={`${route.from_city} to ${route.to_city}`} className="h-44 w-full object-cover" />
            ) : (
              <div className="grid h-44 place-items-center bg-slate-100 text-sm font-bold text-slate-400">No route image</div>
            )}
            <div className="p-5">
              <p className="text-lg font-black">{route.from_city} to {route.to_city}</p>
              <p className="mt-2 text-sm text-slate-600">{route.bus_count || 0} scheduled buses</p>
              {route.base_price && <p className="mt-4 text-sm font-bold text-blue-700">From NPR {route.base_price}</p>}
              <button
                onClick={() => navigate(`/buses?from=${route.from_city}&to=${route.to_city}`)}
                className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-black text-white hover:bg-blue-700"
              >
                Book now
              </button>
            </div>
          </motion.div>
        ))}
        {!routes.length && <EmptyState text="No routes are available yet. Admin can add routes from the dashboard." />}
      </div>
    </PageShell>
  );
}
