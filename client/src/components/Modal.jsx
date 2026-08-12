import { motion } from "framer-motion";

export default function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-lg rounded-md border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between border-b border-slate-200 pb-4">
          <h2 className="text-2xl font-black text-slate-950">{title}</h2>
          <button onClick={onClose} className="rounded-md border border-slate-300 bg-white px-3 py-1 text-sm font-black text-slate-700 hover:bg-blue-50 hover:text-blue-600">Close</button>
        </div>
        {children}
      </motion.div>
    </div>
  );
}
