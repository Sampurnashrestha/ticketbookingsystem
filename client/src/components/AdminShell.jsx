export default function AdminShell({ title, subtitle, children }) {
  return (
    <section>
      <div className="mb-8 border-b border-zinc-200 pb-6">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-zinc-500">Admin</p>
        <h1 className="mt-2 text-4xl font-black text-black">{title}</h1>
        <p className="mt-2 max-w-2xl text-zinc-600">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}
