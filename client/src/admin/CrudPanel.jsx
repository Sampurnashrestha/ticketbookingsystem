import { useEffect, useState } from "react";
import { api } from "../api";
import AdminShell from "../components/AdminShell.jsx";
import { Field } from "../components/FormControls.jsx";
import Modal from "../components/Modal.jsx";
import { labelize } from "../utils/format";

export default function CrudPanel({ title, endpoint, emptyItem, columns, collectionKey, hasImageUpload = false }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(emptyItem);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [message, setMessage] = useState("");

  const load = async () => {
    const { data } = await api.get(endpoint);
    setRows(data[collectionKey] || []);
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setForm(emptyItem);
    setImageFile(null);
    setImagePreview("");
    setEditingId(null);
    setError("");
    setIsFormOpen(true);
  };

  const save = async () => {
    setError("");
    try {
      const payload = hasImageUpload ? formDataFrom(form, imageFile) : form;
      if (editingId) {
        await api.put(`${endpoint}/${editingId}`, payload);
      } else {
        await api.post(endpoint, payload);
      }
      setForm(emptyItem);
      setImageFile(null);
      setImagePreview("");
      setEditingId(null);
      setIsFormOpen(false);
      setConfirmAction(null);
      setMessage(editingId ? "Record updated successfully." : "Record created successfully.");
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to save.");
      setConfirmAction(null);
    }
  };

  const edit = (row) => {
    const next = {};
    Object.keys(emptyItem).forEach((key) => { next[key] = row[key] || ""; });
    setForm(next);
    setImageFile(null);
    setImagePreview(row.image ? imageSrc(row.image, row) : "");
    setEditingId(row.id);
    setError("");
    setIsFormOpen(true);
  };

  const remove = async (row) => {
    setError("");
    try {
      await api.delete(`${endpoint}/${row.id}`);
      setConfirmAction(null);
      setMessage("Record deleted successfully.");
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to delete.");
      setConfirmAction(null);
    }
  };

  const submitForm = (event) => {
    event.preventDefault();
    setConfirmAction({
      title: editingId ? "Update record?" : "Create record?",
      text: editingId ? "Confirm this edit before saving changes." : "Confirm this add operation before creating the record.",
      confirmLabel: editingId ? "Update" : "Create",
      tone: "black",
      onConfirm: save,
    });
  };

  return (
    <AdminShell title={title} subtitle="Create, update, and delete records from the backend.">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {message && <p className="rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm font-bold text-black shadow-sm">{message}</p>}
          {error && !isFormOpen && <p className="rounded-md bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{error}</p>}
        </div>
        <button onClick={openAdd} className="w-fit rounded-md bg-black px-4 py-3 text-sm font-black text-white shadow-sm transition hover:bg-zinc-800">
          Add {singularTitle(title)}
        </button>
      </div>

      <div className="overflow-auto rounded-md border border-zinc-200 bg-white shadow-sm">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-100 text-xs uppercase text-zinc-600">
            <tr>{columns.map((column) => <th key={column} className="px-4 py-3">{labelize(column)}</th>)}<th className="px-4 py-3">Actions</th></tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-zinc-100 transition hover:bg-zinc-50">
                {columns.map((column) => <td key={column} className="px-4 py-3">{renderCell(column, row)}</td>)}
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => edit(row)} className="rounded-md border border-zinc-300 bg-white px-3 py-1 font-bold text-black hover:bg-zinc-100">Edit</button>
                    <button
                      onClick={() => setConfirmAction({
                        title: "Delete record?",
                        text: "Confirm this delete operation. This cannot be undone.",
                        confirmLabel: "Delete",
                        tone: "red",
                        onConfirm: () => remove(row),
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

      {isFormOpen && (
        <Modal title={editingId ? `Edit ${singularTitle(title)}` : `Add ${singularTitle(title)}`} onClose={() => setIsFormOpen(false)}>
          <form onSubmit={submitForm} className="grid gap-4">
            {hasImageUpload && (
              <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3">
                {(imagePreview || form.image) && <ImagePreview src={imagePreview || imageSrc(form.image, form)} label="Selected image preview" />}
                <label className="mt-3 grid gap-2 text-sm font-bold text-zinc-700">
                  Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      setImageFile(file);
                      setImagePreview(file ? URL.createObjectURL(file) : "");
                    }}
                    className="rounded-md border border-zinc-300 bg-white px-3 py-2.5 font-medium text-black outline-none transition file:mr-3 file:rounded-md file:border-0 file:bg-black file:px-3 file:py-2 file:text-sm file:font-bold file:text-white focus:border-black focus:ring-4 focus:ring-zinc-200"
                  />
                </label>
              </div>
            )}
            <div className="grid gap-3 md:grid-cols-2">
              {Object.keys(emptyItem).filter((key) => !(hasImageUpload && key === "image")).map((key) => (
                <Field
                  key={key}
                  label={key === "image" ? "Image" : labelize(key)}
                  type={key.includes("date") ? "date" : key.includes("time") ? "time" : key === "password" ? "password" : key === "image" ? "url" : "text"}
                  value={form[key] || ""}
                  onChange={(value) => setForm({ ...form, [key]: value })}
                />
              ))}
            </div>
            {error && <p className="rounded-md bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setIsFormOpen(false)} className="rounded-md border border-zinc-300 px-4 py-3 text-sm font-bold">
                Cancel
              </button>
              <button className="rounded-md bg-black px-4 py-3 text-sm font-bold text-white hover:bg-zinc-800">
                {editingId ? "Update" : "Create"}
              </button>
            </div>
          </form>
        </Modal>
      )}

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

function renderCell(column, row) {
  if (column === "image") {
    return row.image ? <ImagePreview src={imageSrc(row.image, row)} label={row.fullname || row.bus_name || `${row.from_city} to ${row.to_city}`} compact /> : <span className="text-zinc-400">No image</span>;
  }
  return row[column];
}

function ImagePreview({ src, label, compact = false }) {
  return (
    <div className={compact ? "flex items-center gap-3" : "rounded-md border border-zinc-200 bg-zinc-50 p-3"}>
      <img
        src={src}
        alt={label}
        className={compact ? "h-12 w-16 rounded-md object-cover" : "h-32 w-full rounded-lg object-cover"}
        onError={(event) => { event.currentTarget.style.display = "none"; }}
      />
      {compact && <span className="max-w-32 truncate text-xs font-semibold text-zinc-500">{label}</span>}
    </div>
  );
}

function imageSrc(src, row) {
  if (!src || src.startsWith("http") || src.startsWith("data:") || src.startsWith("/")) return src;
  if (row.bus_name || row.travel_date) return `/static/images/buses/${src}`;
  if (row.base_price !== undefined || row.bus_count !== undefined) return `/static/images/routes/${src}`;
  return src;
}

function formDataFrom(form, imageFile) {
  const data = new FormData();
  Object.entries(form).forEach(([key, value]) => {
    if (key !== "image") data.append(key, value ?? "");
  });
  if (imageFile) data.append("image", imageFile);
  return data;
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

function singularTitle(title) {
  return title.replace(" management", "").replace(/^./, (letter) => letter.toUpperCase());
}
