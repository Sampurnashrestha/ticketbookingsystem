import { useEffect, useState } from "react";
import { api } from "../api";
import EmptyState from "../components/EmptyState.jsx";
import { Field, Select } from "../components/FormControls.jsx";
import PageShell from "../components/PageShell.jsx";
import Status from "../components/Status.jsx";
import { labelize } from "../utils/format";

export default function ProfilePage({ auth, navigate, refreshAuth }) {
  const [profile, setProfile] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!auth.user) {
      navigate("/login");
      return;
    }
    api.get("/profile").then(({ data }) => {
      setProfile(data.user);
      setBookings(data.bookings || []);
    });
  }, [auth.user]);

  const save = async () => {
    const { data } = await api.patch("/profile", profile);
    setProfile(data.user);
    await refreshAuth();
    setMessage("Profile updated.");
  };

  if (!profile) return <PageShell title="Profile" subtitle="Loading your account..." />;

  return (
    <PageShell title="Profile" subtitle="Manage passenger information and previous booking status.">
      {message && <div className="mb-4 rounded-lg bg-blue-50 p-4 text-sm font-bold text-blue-700">{message}</div>}
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-xl font-black">Passenger details</h2>
          <div className="grid gap-3">
            {["fullname", "email", "phone"].map((key) => (
              <Field key={key} label={labelize(key)} value={profile[key] || ""} onChange={(value) => setProfile({ ...profile, [key]: value })} />
            ))}
            <Select label="Gender" value={profile.gender || ""} onChange={(value) => setProfile({ ...profile, gender: value })} options={["", "Male", "Female", "Other"]} />
            <Field
              label="Age"
              type="number"
              value={profile.age || ""}
              onChange={(value) => setProfile({ ...profile, age: value.replace(/\D/g, "") })}
            />
            <Field label="Address" value={profile.address || ""} onChange={(value) => setProfile({ ...profile, address: value })} />
            <button onClick={save} className="rounded-lg bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700">Save profile</button>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-xl font-black">Booking details</h2>
          <div className="space-y-3">
            {bookings.map((booking) => (
              <div key={booking.id} className="rounded-lg bg-slate-50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-black">{booking.booking_code || `Booking #${booking.id}`}</p>
                    <p className="mt-1 text-sm text-slate-600">{booking.from_city} to {booking.to_city}</p>
                  </div>
                  <Status status={booking.status} />
                </div>
                <p className="mt-3 text-sm text-slate-600">Seats: {booking.seats} | NPR {booking.total_amount}</p>
              </div>
            ))}
            {!bookings.length && <EmptyState text="No previous bookings yet." />}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
