import Logo from "../components/Logo.jsx";

const aboutHero = "/images/image.png";

export default function AboutPage() {
  return (
    <div className="bg-[#f5f8ff] text-slate-950">
      <section className="relative grid min-h-[58vh] place-items-center overflow-hidden px-4 text-center sm:px-6">
        <img src={aboutHero} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-slate-950/45" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,23,42,0.18),rgba(15,23,42,0.62))]" />
        <div className="relative z-10 mx-auto max-w-4xl py-20">
          <div className="flex justify-center">
            <Logo className="h-14 w-auto" dark />
          </div>
          <h1 className="mt-4 text-5xl font-black leading-none text-white sm:text-7xl">About Us</h1>
          <p className="mx-auto mt-6 max-w-2xl text-base font-semibold leading-7 text-blue-50">
            A focused ticket management system built for simple bus search, seat selection, secure booking, and clear travel records.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-blue-600">What We Do</p>
          <h2 className="mt-3 text-4xl font-black leading-tight sm:text-5xl">Making bus booking easier from search to ticket</h2>
          <p className="mt-4 text-sm font-semibold leading-7 text-slate-500">
            TicketGo connects travelers with available routes, live seat choices, booking confirmation, and admin controls in one clean workflow.
          </p>
        </div>

        <div className="mx-auto max-w-4xl">
          <div className="space-y-6 text-left text-base font-semibold leading-8 text-slate-600">
            <p>
              TicketGo is designed to make bus ticket booking simple, fast, and reliable. Travelers can search routes, compare available buses, choose travel dates, select pickup and drop points, and book seats through a clean step-by-step process.
            </p>
            <p>
              The system helps passengers manage their journey from one place. After booking, users can view their profile, check booking details, see selected seats, review payment information, and print a ready-to-use ticket.
            </p>
            <p>
              TicketGo also includes an admin dashboard for managing buses, routes, users, and bookings. This keeps daily operations organized while giving passengers a smoother experience from search to final ticket confirmation.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
