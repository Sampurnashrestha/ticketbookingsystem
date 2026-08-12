export default function Status({ status }) {
  const color = {
    Confirmed: "bg-blue-50 text-blue-700",
    Completed: "bg-blue-50 text-blue-700",
    Pending: "bg-amber-50 text-amber-700",
    Cancelled: "bg-red-50 text-red-700",
  }[status] || "bg-slate-100 text-slate-700";
  return <span className={`rounded-full px-3 py-1 text-xs font-black ${color}`}>{status}</span>;
}
