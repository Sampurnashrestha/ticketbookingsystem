import { useEffect, useState } from "react";
import { api } from "../api";
import AdminShell from "../components/AdminShell.jsx";
import SimpleTable from "../components/SimpleTable.jsx";

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [trendView, setTrendView] = useState("month");
  useEffect(() => {
    api.get("/admin/dashboard").then(({ data }) => setData(data));
  }, []);
  const metrics = data?.metrics || {};
  const trends = data?.booking_trends || {};
  const trendRows = trends[trendView] || [];

  return (
    <AdminShell title="Dashboard" subtitle="Operations overview for users, buses, routes, and bookings.">
      <div className="grid gap-4 md:grid-cols-4">
        {[
          ["Users", metrics.total_users || 0],
          ["Bookings", metrics.total_bookings || 0],
          ["Buses", metrics.total_buses || 0],
          ["Revenue", `NPR ${metrics.total_revenue || 0}`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-md border border-zinc-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-black uppercase tracking-wide text-zinc-500">{label}</p>
            <p className="mt-3 text-3xl font-black text-black">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-md border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-black text-black">Booking trend</h3>
            <p className="mt-1 text-sm font-semibold text-zinc-500">Line graph by week, month, and year.</p>
          </div>
          <div className="flex w-fit rounded-md border border-zinc-300 bg-zinc-100 p-1">
            {[
              ["week", "Week"],
              ["month", "Month"],
              ["year", "Year"],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTrendView(key)}
                className={`rounded px-4 py-2 text-sm font-black transition ${trendView === key ? "bg-black text-white" : "text-zinc-600 hover:bg-white hover:text-black"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <LineChart rows={trendRows} />
      </div>

      <div className="mt-6 rounded-md border border-zinc-200 bg-white p-5 shadow-sm">
        <h3 className="text-lg font-black text-black">Recent bookings</h3>
        <SimpleTable rows={data?.recent_bookings || []} columns={["booking_code", "passenger_name", "from_city", "to_city", "status"]} />
      </div>
    </AdminShell>
  );
}

function LineChart({ rows }) {
  const chartRows = rows.length ? rows : [{ label: "No data", bookings: 0, revenue: 0 }];
  const width = 720;
  const height = 260;
  const padding = 36;
  const maxValue = Math.max(...chartRows.map((row) => Number(row.bookings) || 0), 1);
  const points = chartRows.map((row, index) => {
    const x = chartRows.length === 1 ? width / 2 : padding + (index * (width - padding * 2)) / (chartRows.length - 1);
    const y = height - padding - ((Number(row.bookings) || 0) / maxValue) * (height - padding * 2);
    return { x, y, ...row };
  });
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");

  return (
    <div>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-72 min-w-[720px] w-full">
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#d4d4d8" strokeWidth="1" />
          <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="#d4d4d8" strokeWidth="1" />
          {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
            const y = height - padding - tick * (height - padding * 2);
            return (
              <g key={tick}>
                <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="#f4f4f5" strokeWidth="1" />
                <text x={8} y={y + 4} className="fill-zinc-500 text-[11px] font-bold">{Math.round(maxValue * tick)}</text>
              </g>
            );
          })}
          <path d={path} fill="none" stroke="#000" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {points.map((point) => (
            <g key={point.label}>
              <circle cx={point.x} cy={point.y} r="5" fill="#fff" stroke="#000" strokeWidth="3" />
              <text x={point.x} y={height - 8} textAnchor="middle" className="fill-zinc-600 text-[11px] font-bold">{shortLabel(point.label)}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <TrendStat label="Total bookings" value={chartRows.reduce((sum, row) => sum + (Number(row.bookings) || 0), 0)} />
        <TrendStat label="Peak bookings" value={maxValue} />
        <TrendStat label="Revenue" value={`NPR ${chartRows.reduce((sum, row) => sum + (Number(row.revenue) || 0), 0)}`} />
      </div>
    </div>
  );
}

function TrendStat({ label, value }) {
  return (
    <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3">
      <p className="text-xs font-black uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 text-xl font-black text-black">{value}</p>
    </div>
  );
}

function shortLabel(label) {
  if (!label) return "-";
  if (label.includes("-W")) return label.split("-W")[1] ? `W${label.split("-W")[1]}` : label;
  if (/^\d{4}-\d{2}$/.test(label)) return label.slice(5);
  return label;
}
