import { useEffect, useState } from "react";
import { api } from "../api";
import AdminShell from "../components/AdminShell.jsx";
import Status from "../components/Status.jsx";

export default function AdminBookings() {
  const [rows, setRows] = useState([]);
  const [confirmAction, setConfirmAction] = useState(null);
  const [message, setMessage] = useState("");
  const load = () => api.get("/admin/bookings").then(({ data }) => setRows(data.bookings || []));
  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    await api.delete(`/admin/bookings/${id}`);
    setConfirmAction(null);
    setMessage("Booking deleted successfully.");
    load();
  };

  return (
    <AdminShell title="Booking management" subtitle="Review, update status, and remove bookings.">
      {message && <p className="mb-5 w-fit rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm font-bold text-black shadow-sm">{message}</p>}
      <div className="overflow-hidden rounded-md border border-zinc-200 bg-white shadow-sm">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-100 text-xs uppercase text-zinc-600">
            <tr>{["Passenger", "Route", "Seats", "Amount", "Status", "Actions"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-zinc-100 transition hover:bg-zinc-50">
                <td className="px-4 py-3">{row.passenger_name}</td>
                <td className="px-4 py-3">{row.from_city} to {row.to_city}</td>
                <td className="px-4 py-3">{row.seats}</td>
                <td className="px-4 py-3">NPR {row.total_amount}</td>
                <td className="px-4 py-3"><Status status={row.status} /></td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setConfirmAction({
                        title: "Delete booking?",
                        text: `Confirm delete operation for ${row.booking_code}.`,
                        confirmLabel: "Delete",
                        tone: "red",
                        onConfirm: () => remove(row.id),
                      })}
                      className="rounded-md border border-zinc-300 bg-black px-3 py-1 font-bold text-white hover:bg-zinc-800"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {confirmAction && (
        <ConfirmDialog
          title={confirmAction.title}
          text={confirmAction.text}
          confirmLabel={confirmAction.confirmLabel}
          tone={confirmAction.tone}
          onCancel={() => setConfirmAction(null)}
          onConfirm={confirmAction.onConfirm}
        />
      )}
    </AdminShell>
  );
}

function ConfirmDialog({ title, text, confirmLabel, tone = "black", onCancel, onConfirm }) {
  const confirmClass = tone === "red" ? "bg-black hover:bg-zinc-800" : "bg-black hover:bg-zinc-800";
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4">
      <div className="w-full max-w-sm rounded-md border border-zinc-200 bg-white p-6 shadow-2xl">
        <h2 className="text-xl font-black text-black">{title}</h2>
        <p className="mt-2 leading-6 text-zinc-600">{text}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onCancel} className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-bold">
            Cancel
          </button>
          <button onClick={onConfirm} className={`rounded-md px-4 py-2 text-sm font-bold text-white ${confirmClass}`}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
