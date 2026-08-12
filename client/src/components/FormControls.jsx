export function Field({ label, value = "", onChange = () => {}, type = "text" }) {
  return (
    <label className="grid gap-2 text-sm font-bold text-slate-700">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-md border border-slate-200 bg-white px-3 py-2.5 font-medium text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
      />
    </label>
  );
}

export function Select({ label, value, onChange, options }) {
  return (
    <label className="grid gap-2 text-sm font-bold text-slate-700">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="rounded-md border border-slate-200 bg-white px-3 py-2.5 font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100">
        {options.map((option) => <option key={option} value={option}>{option || "Any"}</option>)}
      </select>
    </label>
  );
}
