import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { cityOptions } from "../constants";
import EmptyState from "../components/EmptyState.jsx";
import { Field, Select } from "../components/FormControls.jsx";
import Logo from "../components/Logo.jsx";

const paymentMethods = ["Credit / Debit Card", "eSewa", "Khalti", "Bank Transfer", "Pay at Counter"];
const emptyPaymentDetails = {
  card_name: "",
  card_number: "",
  expiry: "",
  cvv: "",
  wallet_id: "",
  wallet_pin: "",
  bank_name: "",
  account_name: "",
  reference_no: "",
  counter_name: "",
  counter_phone: "",
};

export default function BusesPage({ auth, navigate }) {
  const params = new URLSearchParams(window.location.search);
  const [filters, setFilters] = useState({
    from: params.get("from") || "",
    to: params.get("to") || "",
    date: params.get("date") || "",
    passengers: params.get("passengers") || "1",
  });
  const [initialPickup] = useState(params.get("pickup") || "");
  const [initialDrop] = useState(params.get("drop") || "");
  const [buses, setBuses] = useState([]);
  const [selectedBus, setSelectedBus] = useState(null);
  const [seatData, setSeatData] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [pickupPoint, setPickupPoint] = useState("");
  const [dropPoint, setDropPoint] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(paymentMethods[0]);
  const [paymentDetails, setPaymentDetails] = useState(emptyPaymentDetails);
  const [bookingStep, setBookingStep] = useState("seats");
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [paymentError, setPaymentError] = useState("");

  const passengerCount = Math.max(1, Number(filters.passengers) || 1);

  const loadBuses = async () => {
    const { data } = await api.get("/buses", { params: filters });
    setBuses(data.buses || []);
  };

  useEffect(() => {
    loadBuses().catch(() => setBuses([]));
  }, []);

  const grouped = useMemo(() => {
    const groups = new Map();
    buses.forEach((bus) => {
      const key = `${bus.from_city}-${bus.to_city}-${bus.travel_date}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(bus);
    });
    return Array.from(groups.values());
  }, [buses]);

  const openSeatSelection = async (bus) => {
    if (!auth.user) {
      window.sessionStorage.setItem("ticketgo_after_login", window.location.pathname + window.location.search);
      navigate("/login");
      return;
    }
    setError("");
    setMessage("");
    setSelectedBus(bus);
    setSelectedSeats([]);
    setPaymentMethod(paymentMethods[0]);
    setPaymentDetails(emptyPaymentDetails);
    setBookingStep("seats");
    setConfirmedBooking(null);
    setPaymentError("");
    const { data } = await api.get(`/buses/${bus.id}/seats`);
    setSeatData(data);
    setPickupPoint(initialPickup || data.pickup_points?.[0] || "");
    setDropPoint(initialDrop || data.drop_points?.[0] || "");
  };

  const runSearch = async () => {
    setError("");
    setMessage("");
    await loadBuses();
  };

  const toggleSeat = (seat) => {
    if (seatData?.booked_seats?.includes(seat)) return;
    setSelectedSeats((current) => {
      if (current.includes(seat)) return current.filter((item) => item !== seat);
      if (current.length >= passengerCount) return current;
      return [...current, seat];
    });
  };

  const createBooking = async () => {
    if (!selectedBus || selectedSeats.length !== passengerCount) {
      setError(`Select ${passengerCount} seat${passengerCount > 1 ? "s" : ""}.`);
      return;
    }
    try {
      const total = (selectedBus.price || 0) * selectedSeats.length;
      const { data } = await api.post("/bookings", {
        bus_id: selectedBus.id,
        selected_seats: selectedSeats,
        passenger: {
          fullname: auth.user.fullname,
          phone: auth.user.phone,
          email: auth.user.email,
          gender: auth.user.gender,
          age: auth.user.age,
        },
        pickup_point: pickupPoint,
        drop_point: dropPoint,
        payment_method: paymentMethod,
        payment_reference: paymentSummary(paymentMethod, paymentDetails),
      });
      setConfirmedBooking({
        ...data.booking,
        bus: selectedBus,
        passenger: auth.user,
        seats: selectedSeats,
        pickup_point: pickupPoint,
        drop_point: dropPoint,
        payment_method: paymentMethod,
        payment_reference: paymentSummary(paymentMethod, paymentDetails),
        total_amount: data.booking.total_amount || total,
      });
      setBookingStep("ticket");
      setMessage(`Booking confirmed: ${data.booking.booking_code}`);
      await loadBuses();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to confirm booking.");
      if (selectedBus) {
        api.get(`/buses/${selectedBus.id}/seats`).then(({ data }) => setSeatData(data)).catch(() => {});
      }
      setBookingStep("seats");
    }
  };

  const updatePaymentMethod = (method) => {
    setPaymentMethod(method);
    setPaymentDetails(emptyPaymentDetails);
    setPaymentError("");
  };

  const updatePaymentDetails = (key, value) => {
    setPaymentDetails((current) => ({ ...current, [key]: value }));
    setPaymentError("");
  };

  const confirmPayment = () => {
    const validationError = validatePaymentDetails(paymentMethod, paymentDetails);
    if (validationError) {
      setPaymentError(validationError);
      return;
    }
    createBooking();
  };

  const closeBooking = () => {
    setSelectedBus(null);
    setSeatData(null);
    setSelectedSeats([]);
    setConfirmedBooking(null);
    setBookingStep("seats");
    setPaymentDetails(emptyPaymentDetails);
    setPaymentError("");
  };

  return (
    <div className="bg-[#f6f8fc]">
      <section className="border-b border-slate-200 bg-[#eef5ff] px-4 py-16 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-slate-400">Search results</p>
            <h1 className="mt-2 text-4xl font-black">Available Buses</h1>
            <p className="mt-2 font-semibold text-slate-500">
              {filters.from || "Any city"} to {filters.to || "Any city"} | {passengerCount} passenger{passengerCount > 1 ? "s" : ""}
            </p>
          </div>
          <button onClick={() => navigate("/")} className="rounded-full border border-blue-300 px-6 py-3 text-sm font-black text-blue-600 hover:bg-blue-50">New Search</button>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-5">
          <Select label="From" value={filters.from} onChange={(value) => setFilters({ ...filters, from: value })} options={["", ...cityOptions]} />
          <Select label="To" value={filters.to} onChange={(value) => setFilters({ ...filters, to: value })} options={["", ...cityOptions]} />
          <Field label="Date" type="date" value={filters.date} onChange={(value) => setFilters({ ...filters, date: value })} />
          <Select label="Passengers" value={filters.passengers} onChange={(value) => setFilters({ ...filters, passengers: value })} options={["1", "2", "3", "4", "5", "6"]} />
          <button onClick={runSearch} className="mt-6 rounded-lg bg-blue-600 px-4 py-3 text-sm font-black text-white md:mt-auto">Search</button>
        </div>

        {message && <div className="mb-5 rounded-lg bg-blue-50 p-4 text-sm font-black text-blue-700">{message}</div>}
        {error && <div className="mb-5 rounded-lg bg-red-50 p-4 text-sm font-black text-red-700">{error}</div>}

        <div className="space-y-7">
          {grouped.map((items) => <BusGroup key={`${items[0].from_city}-${items[0].to_city}-${items[0].travel_date}`} buses={items} onSelect={openSeatSelection} />)}
          {!buses.length && <EmptyState text="No buses found for this search." />}
        </div>
      </section>

      {selectedBus && seatData && (
        <BookingOverlay
          bus={selectedBus}
          seatData={seatData}
          passengerCount={passengerCount}
          selectedSeats={selectedSeats}
          pickupPoint={pickupPoint}
          dropPoint={dropPoint}
          paymentMethod={paymentMethod}
          paymentDetails={paymentDetails}
          bookingStep={bookingStep}
          confirmedBooking={confirmedBooking}
          user={auth.user}
          error={error}
          paymentError={paymentError}
          onClose={closeBooking}
          onSeatToggle={toggleSeat}
          onPickupChange={setPickupPoint}
          onDropChange={setDropPoint}
          onPaymentChange={updatePaymentMethod}
          onPaymentDetailChange={updatePaymentDetails}
          onPayment={() => setBookingStep("payment")}
          onBackToSeats={() => setBookingStep("seats")}
          onConfirm={confirmPayment}
        />
      )}
    </div>
  );
}

function BookingOverlay(props) {
  const {
    bus,
    seatData,
    passengerCount,
    selectedSeats,
    pickupPoint,
    dropPoint,
    paymentMethod,
    paymentDetails,
    bookingStep,
    confirmedBooking,
    user,
    error,
    paymentError,
    onClose,
    onSeatToggle,
    onPickupChange,
    onDropChange,
    onPaymentChange,
    onPaymentDetailChange,
    onPayment,
    onBackToSeats,
    onConfirm,
  } = props;
  const total = (bus.price || 0) * selectedSeats.length;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 p-4">
      <div className="mx-auto my-6 w-full max-w-5xl rounded-xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 no-print">
          <div>
            <h2 className="text-2xl font-black">{bookingStep === "payment" ? "Choose Payment Method" : bookingStep === "ticket" ? "Ticket Ready" : "Select Your Seats"}</h2>
            <p className="mt-1 text-sm font-semibold text-slate-500">{bookingStep === "seats" ? `Choose up to ${passengerCount} seat${passengerCount > 1 ? "s" : ""} for your trip.` : "Complete your booking securely."}</p>
          </div>
          <button onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-black hover:bg-slate-50">Close</button>
        </div>

        {bookingStep === "seats" && (
          <div className="p-6">
            <BusTripSummary bus={bus} passengerCount={passengerCount} pickupPoint={pickupPoint} dropPoint={dropPoint} />
            <div className="mx-auto mt-8 max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-6 rounded-lg bg-blue-600 py-3 text-center text-sm font-black text-white">Driver</div>
              <SeatMap seats={seatData.seats} bookedSeats={seatData.booked_seats} selectedSeats={selectedSeats} onSeatToggle={onSeatToggle} />
              <div className="mt-5 flex flex-wrap justify-center gap-5 text-sm font-bold text-slate-600">
                <Legend color="bg-slate-200" label="Available" />
                <Legend color="bg-blue-600" label="Selected" />
                <Legend color="bg-red-200" label="Booked" />
              </div>
              <div className="mt-8 rounded-xl border border-slate-200 p-5">
                <h3 className="text-xl font-black text-blue-700">Booking Summary</h3>
                <p className="mt-4 text-sm font-bold">Selected Seats: {selectedSeats.join(", ") || "-"}</p>
                <p className="mt-3 text-sm font-bold">Total Seats: {selectedSeats.length}</p>
                <p className="mt-3 text-sm font-bold">Price per Seat: NPR {bus.price}</p>
                <p className="mt-4 text-2xl font-black text-blue-600">Total: NPR {total}</p>
              </div>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Select label="Pickup point" value={pickupPoint} onChange={onPickupChange} options={seatData.pickup_points || []} />
              <Select label="Drop point" value={dropPoint} onChange={onDropChange} options={seatData.drop_points || []} />
            </div>
            {error && <p className="mt-5 rounded-lg bg-red-50 p-4 text-sm font-black text-red-700">{error}</p>}
            <button
              onClick={onPayment}
              disabled={selectedSeats.length !== passengerCount}
              className="mt-6 w-full rounded-full bg-blue-600 px-6 py-4 text-base font-black text-white shadow-lg shadow-blue-600/20 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              Continue to Payment
            </button>
          </div>
        )}

        {bookingStep === "payment" && (
          <div className="mx-auto max-w-4xl p-6">
            <div className="rounded-xl border border-slate-200 p-5">
              <div className="grid gap-4 text-lg text-slate-700 md:grid-cols-2">
                <p><strong>Passenger:</strong> {user?.fullname}</p>
                <p><strong>Bus:</strong> {bus.bus_name}</p>
                <p><strong>Seats:</strong> {selectedSeats.join(", ")}</p>
                <p><strong>Total:</strong> NPR {total}</p>
                <p><strong>Pickup:</strong> {pickupPoint}</p>
                <p><strong>Drop:</strong> {dropPoint}</p>
              </div>
            </div>
            <div className="mt-7 grid gap-4">
              {paymentMethods.map((method) => (
                <label key={method} className={`flex cursor-pointer items-center gap-4 rounded-xl border p-5 text-lg font-black ${paymentMethod === method ? "border-blue-600 bg-blue-50 text-slate-900" : "border-slate-300 bg-white text-slate-700"}`}>
                  <input type="radio" checked={paymentMethod === method} onChange={() => onPaymentChange(method)} className="h-5 w-5 accent-blue-600" />
                  {method}
                </label>
              ))}
            </div>
            <PaymentDetailsForm method={paymentMethod} details={paymentDetails} onChange={onPaymentDetailChange} />
            {paymentError && <p className="mt-5 rounded-lg bg-red-50 p-4 text-sm font-black text-red-700">{paymentError}</p>}
            {error && <p className="mt-5 rounded-lg bg-red-50 p-4 text-sm font-black text-red-700">{error}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={onBackToSeats} className="rounded-full border border-slate-300 px-6 py-4 text-sm font-black text-slate-700 hover:bg-slate-50">Back to seats</button>
              <button onClick={onConfirm} className="min-w-0 flex-1 rounded-full bg-blue-600 px-6 py-4 text-base font-black text-white shadow-lg shadow-blue-600/20">Confirm Booking</button>
            </div>
          </div>
        )}

        {bookingStep === "ticket" && confirmedBooking && (
          <div className="p-6">
            <PrintableTicket booking={confirmedBooking} />
            <div className="mt-6 flex flex-wrap justify-center gap-3 no-print">
              <button onClick={() => window.print()} className="rounded-full bg-blue-600 px-8 py-4 text-sm font-black text-white shadow-lg shadow-blue-600/20">Print Ticket</button>
              <button onClick={onClose} className="rounded-full border border-slate-300 px-8 py-4 text-sm font-black text-slate-700 hover:bg-slate-50">Done</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function BusTripSummary({ bus, passengerCount, pickupPoint, dropPoint }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm font-bold text-red-700">
      <h3 className="text-xl font-black text-slate-950">{bus.bus_name}</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <p>Route: {bus.from_city} to {bus.to_city}</p>
        <p>Departure: {bus.departure_time}</p>
        <p>Date: {bus.travel_date}</p>
        <p>Arrival: {bus.arrival_time}</p>
        <p>Passengers: {passengerCount}</p>
        <p>Price per Seat: NPR {bus.price}</p>
        <p>Pickup: {pickupPoint}</p>
        <p>Drop: {dropPoint}</p>
      </div>
    </div>
  );
}

function SeatMap({ seats, bookedSeats, selectedSeats, onSeatToggle }) {
  const rows = [];
  for (let index = 0; index < seats.length; index += 4) rows.push(seats.slice(index, index + 4));
  return (
    <div className="grid gap-3">
      {rows.map((row, index) => (
        <div key={index} className="grid grid-cols-[1fr_1fr_2.5rem_1fr_1fr] gap-3">
          {row.slice(0, 2).map((seat) => <SeatButton key={seat} seat={seat} booked={bookedSeats.includes(seat)} selected={selectedSeats.includes(seat)} onSeatToggle={onSeatToggle} />)}
          <span />
          {row.slice(2, 4).map((seat) => <SeatButton key={seat} seat={seat} booked={bookedSeats.includes(seat)} selected={selectedSeats.includes(seat)} onSeatToggle={onSeatToggle} />)}
        </div>
      ))}
    </div>
  );
}

function SeatButton({ seat, booked, selected, onSeatToggle }) {
  return (
    <button
      type="button"
      disabled={booked}
      onClick={() => onSeatToggle(seat)}
      className={`h-12 rounded-lg text-sm font-black transition ${booked ? "cursor-not-allowed bg-red-200 text-red-700" : selected ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" : "bg-slate-200 text-slate-700 hover:bg-slate-300"}`}
    >
      {seat}
    </button>
  );
}

function Legend({ color, label }) {
  return <span className="inline-flex items-center gap-2"><span className={`h-4 w-4 rounded ${color}`} />{label}</span>;
}

function PrintableTicket({ booking }) {
  const bus = booking.bus;
  return (
    <div className="ticket-print-area mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="flex items-start justify-between gap-6 border-b border-slate-200 pb-6">
        <div>
          <Logo className="h-12 w-auto" />
          <h2 className="mt-2 text-3xl font-black">Bus Ticket</h2>
          <p className="mt-1 text-sm font-bold text-slate-500">Booking Code: {booking.booking_code}</p>
        </div>
        <div className="rounded-lg bg-blue-600 px-5 py-3 text-right text-white">
          <p className="text-xs font-black uppercase">Total Paid</p>
          <p className="text-2xl font-black">NPR {booking.total_amount}</p>
        </div>
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <TicketField label="Passenger" value={booking.passenger?.fullname} />
        <TicketField label="Email" value={booking.passenger?.email} />
        <TicketField label="Route" value={`${bus.from_city} to ${bus.to_city}`} />
        <TicketField label="Bus" value={bus.bus_name} />
        <TicketField label="Date" value={bus.travel_date} />
        <TicketField label="Departure" value={bus.departure_time} />
        <TicketField label="Arrival" value={bus.arrival_time} />
        <TicketField label="Seats" value={booking.seats.join(", ")} />
        <TicketField label="Pickup" value={booking.pickup_point} />
        <TicketField label="Drop" value={booking.drop_point} />
        <TicketField label="Payment" value={booking.payment_method} />
        <TicketField label="Payment Reference" value={booking.payment_reference} />
        <TicketField label="Status" value={booking.status} />
      </div>
    </div>
  );
}

function TicketField({ label, value }) {
  return (
    <div className="rounded-lg bg-slate-50 p-4">
      <p className="text-xs font-black uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-base font-black text-slate-900">{value || "-"}</p>
    </div>
  );
}

function BusGroup({ buses, onSelect }) {
  const first = buses[0];
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-blue-600 px-6 py-5 text-white">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-2xl font-black">{first.from_city} to {first.to_city}</h2>
          <span className="rounded-full bg-white/20 px-4 py-2 text-sm font-black">{first.travel_date}</span>
        </div>
        <span className="rounded-full bg-white/20 px-4 py-2 text-sm font-black">{buses.length} departure{buses.length > 1 ? "s" : ""}</span>
      </div>
      <div>
        {buses.map((bus) => (
          <div key={bus.id} className="grid gap-5 border-t border-slate-200 px-6 py-7 md:grid-cols-[0.7fr_1.4fr_0.7fr] md:items-center">
            <div>
              <p className="text-2xl font-black text-blue-600">{bus.departure_time}</p>
              <p className="mt-2 text-sm font-semibold text-slate-500">Arrives {bus.arrival_time}</p>
            </div>
            <div>
              <p className="text-xl font-black">{bus.bus_name}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Pill text={`Seats left: ${bus.available_seats}`} />
                <Pill text={`Pickup: ${bus.pickup_point || `${bus.from_city} Bus Park`}`} />
                <Pill text={`Drop: ${bus.drop_point || `${bus.to_city} Bus Park`}`} />
              </div>
            </div>
            <div className="md:text-right">
              <p className="text-sm font-bold text-slate-500">Price per seat</p>
              <p className="mt-1 text-3xl font-black text-blue-600">NPR {bus.price}</p>
              <button onClick={() => onSelect(bus)} className="mt-3 rounded-full bg-blue-600 px-8 py-3 text-sm font-black text-white hover:bg-blue-700">
                Book
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Pill({ text }) {
  return <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-black text-slate-600">{text}</span>;
}

function PaymentDetailsForm({ method, details, onChange }) {
  if (method === "Credit / Debit Card") {
    return (
      <div className="mt-7 rounded-xl border border-blue-100 bg-blue-50/40 p-5">
        <h3 className="text-lg font-black text-slate-950">Card Details</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <PaymentInput label="Name on card" value={details.card_name} onChange={(value) => onChange("card_name", value)} />
          <PaymentInput label="Card number" value={details.card_number} onChange={(value) => onChange("card_number", value.replace(/\D/g, "").slice(0, 16))} placeholder="16 digit card number" />
          <PaymentInput label="Expiry" value={details.expiry} onChange={(value) => onChange("expiry", value)} placeholder="MM/YY" />
          <PaymentInput label="CVV" value={details.cvv} onChange={(value) => onChange("cvv", value.replace(/\D/g, "").slice(0, 4))} placeholder="3 or 4 digits" />
        </div>
      </div>
    );
  }

  if (method === "eSewa" || method === "Khalti") {
    return (
      <div className="mt-7 rounded-xl border border-blue-100 bg-blue-50/40 p-5">
        <h3 className="text-lg font-black text-slate-950">{method} Details</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <PaymentInput label={`${method} ID / mobile`} value={details.wallet_id} onChange={(value) => onChange("wallet_id", value)} />
          <PaymentInput label="Transaction PIN" type="password" value={details.wallet_pin} onChange={(value) => onChange("wallet_pin", value)} />
        </div>
      </div>
    );
  }

  if (method === "Bank Transfer") {
    return (
      <div className="mt-7 rounded-xl border border-blue-100 bg-blue-50/40 p-5">
        <h3 className="text-lg font-black text-slate-950">Bank Transfer Details</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <PaymentInput label="Bank name" value={details.bank_name} onChange={(value) => onChange("bank_name", value)} />
          <PaymentInput label="Account holder name" value={details.account_name} onChange={(value) => onChange("account_name", value)} />
          <PaymentInput label="Transaction reference" value={details.reference_no} onChange={(value) => onChange("reference_no", value)} />
        </div>
      </div>
    );
  }

  return (
    <div className="mt-7 rounded-xl border border-blue-100 bg-blue-50/40 p-5">
      <h3 className="text-lg font-black text-slate-950">Counter Payment Details</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <PaymentInput label="Payer name" value={details.counter_name} onChange={(value) => onChange("counter_name", value)} />
        <PaymentInput label="Phone number" value={details.counter_phone} onChange={(value) => onChange("counter_phone", value)} />
      </div>
    </div>
  );
}

function PaymentInput({ label, value, onChange, type = "text", placeholder = "" }) {
  return (
    <label className="grid gap-2 text-sm font-black text-slate-700">
      {label}
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
      />
    </label>
  );
}

function validatePaymentDetails(method, details) {
  const required = (value) => Boolean(String(value || "").trim());
  if (method === "Credit / Debit Card") {
    if (!required(details.card_name) || !required(details.card_number) || !required(details.expiry) || !required(details.cvv)) return "Fill all card details before confirming.";
    if (details.card_number.length < 13) return "Enter a valid card number.";
    if (details.cvv.length < 3) return "Enter a valid CVV.";
    return "";
  }
  if (method === "eSewa" || method === "Khalti") {
    if (!required(details.wallet_id) || !required(details.wallet_pin)) return `Fill ${method} ID and transaction PIN before confirming.`;
    return "";
  }
  if (method === "Bank Transfer") {
    if (!required(details.bank_name) || !required(details.account_name) || !required(details.reference_no)) return "Fill bank name, account holder, and transaction reference before confirming.";
    return "";
  }
  if (!required(details.counter_name) || !required(details.counter_phone)) return "Fill payer name and phone number before confirming.";
  return "";
}

function paymentSummary(method, details) {
  if (method === "Credit / Debit Card") return details.card_number ? `Card ending ${details.card_number.slice(-4)}` : "";
  if (method === "eSewa" || method === "Khalti") return details.wallet_id;
  if (method === "Bank Transfer") return `${details.bank_name} | Ref ${details.reference_no}`;
  return `${details.counter_name} | ${details.counter_phone}`;
}
