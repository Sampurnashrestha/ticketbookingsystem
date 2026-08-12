import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { api } from "../api";
import { cityOptions } from "../constants";

const heroBus = "/images/hero-bus.png";
const heroVideo = "/images/video/video.mp4";

export default function HomePage({ navigate }) {
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [search, setSearch] = useState({ from: "", to: "", date: "", passengers: "1", pickup: "", drop: "" });
  const [activeField, setActiveField] = useState(null);
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => {
    api.get("/routes").then(({ data }) => setRoutes((data.routes || []).slice(0, 3))).catch(() => setRoutes([]));
    api.get("/buses").then(({ data }) => setBuses((data.buses || []).slice(0, 4))).catch(() => setBuses([]));
  }, []);

  const suggestions = useMemo(() => {
    if (!activeField) return [];
    const query = search[activeField].trim().toLowerCase();
    return (query ? cityOptions.filter((city) => city.toLowerCase().includes(query)) : cityOptions).slice(0, 5);
  }, [activeField, search]);

  const submitSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.from.trim()) params.set("from", search.from.trim());
    if (search.to.trim()) params.set("to", search.to.trim());
    if (search.date) params.set("date", search.date);
    params.set("passengers", search.passengers || "1");
    if (search.pickup.trim()) params.set("pickup", search.pickup.trim());
    if (search.drop.trim()) params.set("drop", search.drop.trim());
    navigate(`/buses${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const routeCards = routes.length ? routes : [
    { id: "r1", from_city: "Kathmandu", to_city: "Pokhara", bus_count: 4 },
    { id: "r2", from_city: "Kathmandu", to_city: "Chitwan", bus_count: 3 },
    { id: "r3", from_city: "Pokhara", to_city: "Kathmandu", bus_count: 5 },
  ];
  const fleetCards = buses.length ? buses : [
    { id: "b1", bus_name: "Tourist Bus", bus_type: "Tourist", from_city: "Kathmandu", to_city: "Chitwan", price: 900, available_seats: 40, travel_date: "2026-07-20", departure_time: "06:30 AM", image_url: heroBus },
    { id: "b2", bus_name: "Deluxe Sofa Bus", bus_type: "Deluxe", from_city: "Kathmandu", to_city: "Pokhara", price: 1500, available_seats: 40, travel_date: "2026-07-20", departure_time: "07:00 AM", image_url: heroBus },
    { id: "b3", bus_name: "Janaki Express", bus_type: "Express", from_city: "Kathmandu", to_city: "Janakpur", price: 1200, available_seats: 40, travel_date: "2026-07-20", departure_time: "07:00 AM", image_url: heroBus },
    { id: "b4", bus_name: "Morning Deluxe", bus_type: "Deluxe", from_city: "Pokhara", to_city: "Kathmandu", price: 1500, available_seats: 40, travel_date: "2026-07-20", departure_time: "07:00 AM", image_url: heroBus },
  ];

  return (
    <div className="overflow-hidden bg-[#f5f8ff] text-[#111827]">
      <section className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
        <video
          className="absolute inset-0 h-full w-full object-cover"
          src={heroVideo}
          autoPlay
          muted
          loop
          playsInline
          poster={heroBus}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-slate-950/20" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,23,42,0.68)_0%,rgba(15,23,42,0.42)_38%,rgba(15,23,42,0.08)_72%,rgba(15,23,42,0.18)_100%)]" />

        <div className="relative z-10 mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl place-items-center px-4 py-16 text-center sm:px-6">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16, ease: "easeOut" }}>
            <h1 className="mx-auto max-w-4xl text-5xl font-black leading-[0.98] tracking-normal text-white sm:text-7xl">
              Ride smarter. <span className="text-blue-300">Book faster.</span> Travel together.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base font-semibold leading-7 text-blue-50">
              Find intercity buses, compare departure times, and reserve seats in a few taps. TicketGo keeps the booking flow simple from search to confirmation.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button onClick={() => setShowSearch(true)} className="rounded-full bg-blue-600 px-6 py-3 text-sm font-black text-white shadow-lg shadow-blue-950/30">Search buses</button>
              <button onClick={() => navigate("/routes")} className="rounded-full border border-white/30 bg-white/15 px-6 py-3 text-sm font-black text-white backdrop-blur hover:bg-white/25">Explore routes</button>
            </div>
          </motion.div>
        </div>
        {showSearch && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-4">
            <motion.div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/25 bg-white shadow-2xl shadow-slate-950/30" initial={{ opacity: 0, y: 22, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.18, ease: "easeOut" }}>
            <button type="button" onClick={() => setShowSearch(false)} className="absolute right-4 top-4 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 shadow-sm hover:bg-slate-50">Close</button>
            <form onSubmit={submitSearch} className="p-6">
              <div className="mb-5 text-center">
                <div>
                  <p className="text-xs font-black uppercase tracking-wide text-blue-600">Plan your ride</p>
                  <h2 className="mt-1 text-2xl font-black">Search available buses</h2>
                </div>
                <span className="mt-3 inline-flex rounded-full bg-blue-50 px-4 py-2 text-xs font-black text-blue-600">Smart booking</span>
              </div>
              <div className="grid gap-3">
                <SearchField label="From" value={search.from} active={activeField === "from"} suggestions={suggestions} onFocus={() => setActiveField("from")} onChange={(value) => { setSearch({ ...search, from: value }); setActiveField("from"); }} onPick={(value) => { setSearch({ ...search, from: value }); setActiveField(null); }} />
                <SearchField label="To" value={search.to} active={activeField === "to"} suggestions={suggestions} onFocus={() => setActiveField("to")} onChange={(value) => { setSearch({ ...search, to: value }); setActiveField("to"); }} onPick={(value) => { setSearch({ ...search, to: value }); setActiveField(null); }} />
                <label className="grid gap-2 text-xs font-black text-slate-700">
                  Departure date
                  <input type="date" value={search.date} onChange={(event) => setSearch({ ...search, date: event.target.value })} className="h-12 rounded-lg border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
                </label>
                <label className="grid gap-2 text-xs font-black text-slate-700">
                  Passengers
                  <select value={search.passengers} onChange={(event) => setSearch({ ...search, passengers: event.target.value })} className="h-12 rounded-lg border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100">
                    {["1", "2", "3", "4", "5", "6"].map((count) => <option key={count}>{count}</option>)}
                  </select>
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <PointSelect label="Pickup point" value={search.pickup} options={pickupOptions(search.from)} onChange={(value) => setSearch({ ...search, pickup: value })} />
                  <PointSelect label="Drop point" value={search.drop} options={pickupOptions(search.to)} onChange={(value) => setSearch({ ...search, drop: value })} />
                </div>
                <button className="mt-1 h-12 rounded-full bg-blue-600 text-sm font-black text-white shadow-lg shadow-blue-600/20">Search buses</button>
              </div>
              <div className="mt-4 flex flex-wrap gap-3 text-xs font-bold text-slate-500">
                <span>Instant confirmation</span><span>Free cancellation</span><span>Secure payment</span>
              </div>
            </form>
            </motion.div>
          </div>
        )}
      </section>

      <InfoSection kicker="How it works" title="Book a seat in three simple steps" subtitle="Keep the flow short: search, choose, confirm.">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["01", "Search route", "Choose your departure city, destination, and travel date."],
            ["02", "Select seats", "Check availability in the seat map and pick your preferred seats."],
            ["03", "Confirm booking", "Finish payment, save the ticket, and download the PDF anytime."],
          ].map(([step, title, text]) => <StepCard key={step} step={step} title={title} text={text} />)}
        </div>
      </InfoSection>

      <InfoSection kicker="Popular routes" title="High-demand corridors with regular departures" subtitle="Use these as quick starting points for the booking flow.">
        <div className="grid gap-5 md:grid-cols-3">
          {routeCards.map((route) => <RouteCard key={route.id} route={route} navigate={navigate} />)}
        </div>
      </InfoSection>

      <InfoSection kicker="Our fleet" title="Travel in comfort with the TicketGo fleet" subtitle="Modern coaches with premium amenities for every route." shaded>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {fleetCards.map((bus) => <FleetCard key={bus.id} bus={bus} navigate={navigate} />)}
        </div>
      </InfoSection>

      <InfoSection kicker="Cities" title="Browse the available route network" subtitle="Quickly jump to the cities in the current database.">
        <div className="flex flex-wrap justify-center gap-3">
          {cityOptions.map((city) => (
            <button key={city} onClick={() => navigate(`/buses?from=${city}`)} className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-black text-slate-700 shadow-sm hover:border-blue-300 hover:text-blue-600">
              {city}
            </button>
          ))}
        </div>
      </InfoSection>
    </div>
  );
}

function SearchField({ label, value, active, suggestions, onFocus, onChange, onPick }) {
  return (
    <label className="relative grid gap-2 text-xs font-black text-slate-700">
      {label}
      <input value={value} onFocus={onFocus} onChange={(event) => onChange(event.target.value)} className="h-12 rounded-lg border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" placeholder={`${label} city`} />
      {active && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-[4.35rem] z-30 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
          {suggestions.map((city) => <button type="button" key={city} onMouseDown={(event) => event.preventDefault()} onClick={() => onPick(city)} className="block w-full px-3 py-2 text-left text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-600">{city}</button>)}
        </div>
      )}
    </label>
  );
}

function PointSelect({ label, value, options, onChange }) {
  return (
    <label className="grid gap-2 text-xs font-black text-slate-700">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-12 rounded-lg border border-slate-200 px-3 text-sm font-semibold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100">
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((point) => <option key={point}>{point}</option>)}
      </select>
    </label>
  );
}

function InfoSection({ kicker, title, subtitle, children, shaded = false }) {
  return (
    <section className={shaded ? "bg-[#edf4ff] py-20" : "py-20"}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-blue-600">{kicker}</p>
          <h2 className="mt-3 text-4xl font-black leading-tight text-slate-950 sm:text-5xl">{title}</h2>
          <p className="mt-4 text-sm font-semibold text-slate-500">{subtitle}</p>
        </div>
        {children}
      </div>
    </section>
  );
}

function StepCard({ step, title, text }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><span className="grid h-10 w-10 place-items-center rounded-lg bg-blue-600 text-sm font-black text-white">{step}</span><h3 className="mt-5 text-xl font-black">{title}</h3><p className="mt-2 text-sm font-semibold leading-6 text-slate-500">{text}</p></div>;
}

function RouteCard({ route, navigate }) {
  return (
    <button onClick={() => navigate(`/buses?from=${route.from_city}&to=${route.to_city}`)} className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/10">
      <div className="relative overflow-hidden rounded-lg">
        <img src={heroBus} alt={`${route.from_city} to ${route.to_city}`} className="h-40 w-full object-cover" />
        <span className="absolute left-3 top-3 rounded-full bg-blue-600 px-3 py-1 text-xs font-black text-white">Popular</span>
      </div>
      <h3 className="mt-5 text-xl font-black">{route.from_city} to {route.to_city}</h3>
      <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">Multiple buses operate this route across the available schedule.</p>
      {route.base_price && <p className="mt-3 text-sm font-black text-blue-600">From NPR {route.base_price}</p>}
      <span className="mt-4 inline-flex rounded-full border border-blue-300 px-4 py-2 text-sm font-black text-blue-600">View buses</span>
    </button>
  );
}

function FleetCard({ bus, navigate }) {
  return (
    <button onClick={() => navigate(`/buses?from=${bus.from_city}&to=${bus.to_city}`)} className="overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/10">
      <div className="relative">
        <img src={bus.image_url || heroBus} alt={bus.bus_name} className="h-44 w-full object-cover" />
        <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-black text-blue-700">{bus.bus_type || "Bus"}</span>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-black">{bus.bus_name}</h3>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black text-blue-600">NPR {bus.price}</span>
        </div>
        <p className="mt-3 text-sm font-bold text-slate-500">{bus.from_city} to {bus.to_city}</p>
        <div className="mt-4 space-y-2 text-xs font-bold text-slate-500">
          <p>{bus.available_seats || 0} seats | {bus.travel_date || "-"}</p>
          <p>{bus.departure_time || "-"}</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {["WiFi", "AC", "Charging Port"].map((item) => <span key={item} className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-black text-slate-500">{item}</span>)}
        </div>
        <span className="mt-5 block rounded-full bg-blue-600 px-4 py-3 text-center text-sm font-black text-white">View Details</span>
      </div>
    </button>
  );
}

function pickupOptions(city) {
  const points = {
    Kathmandu: ["Kalanki", "Gongabu", "Baneshwor", "Koteshwor"],
    Pokhara: ["Tourist Bus Park", "Lakeside", "Prithvi Chowk"],
    Chitwan: ["Bharatpur Bus Park", "Sauraha", "Tandi"],
    Butwal: ["Butwal Bus Park", "Sukh Nagar", "Golpark"],
    Dharan: ["Dharan Bus Park", "Dharan Chowk"],
    Biratnagar: ["Biratnagar Bus Park", "Chowk Bazar"],
    Nepalgunj: ["Nepalgunj Bus Park", "Kohalpur Bazar"],
    Janakpur: ["Janakpur Bus Park", "Janaki Mandir"],
    Lumbini: ["Lumbini Bus Park", "Bhairahawa Bus Park"],
  };
  return points[city] || ["Main Bus Park", "City Center", "Ring Road"];
}
