import Logo from "../components/Logo.jsx";
import { Field } from "../components/FormControls.jsx";

const contactHero = "/images/image.png";

export default function ContactPage() {
  return (
    <div className="bg-[#f5f8ff] text-slate-950">
      <section className="relative grid min-h-[58vh] place-items-center overflow-hidden px-4 text-center sm:px-6">
        <img src={contactHero} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-slate-950/45" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,23,42,0.18),rgba(15,23,42,0.62))]" />
        <div className="relative z-10 mx-auto max-w-4xl py-20">
          <div className="flex justify-center">
            <Logo className="h-14 w-auto" />
          </div>
          <h1 className="mt-4 text-5xl font-black leading-none text-white sm:text-7xl">Contact Us</h1>
          <p className="mx-auto mt-6 max-w-2xl text-base font-semibold leading-7 text-blue-50">
            Reach out for booking help, route information, payment questions, or ticket support.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-blue-600">Location</p>
          <h2 className="mt-3 text-4xl font-black leading-tight sm:text-5xl">Find our office</h2>
          <p className="mt-4 text-sm font-semibold leading-7 text-slate-500">Visit us or check the map for the support center.</p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[0.85fr_1.35fr]">
          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-2xl font-black">Office details</h3>
            <div className="mt-5 grid gap-3">
              <InfoBox label="Address" value="Kalanki, Kathmandu, Nepal" />
              <InfoBox label="Phone" value="+977-9812345678" />
              <InfoBox label="Email" value="support@ticketgo.com" />
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-blue-200 bg-white shadow-sm">
            <iframe
              title="TicketGo office map"
              className="h-80 w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src="https://www.google.com/maps?q=Kalanki,%20Kathmandu,%20Nepal&output=embed"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-blue-600">Message</p>
          <h2 className="mt-3 text-4xl font-black leading-tight sm:text-5xl">Send us a direct note</h2>
          <p className="mt-4 text-sm font-semibold leading-7 text-slate-500">Use the form below for booking support or general questions.</p>
        </div>

        <form className="mx-auto grid max-w-3xl gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name" />
            <Field label="Email address" type="email" />
          </div>
          <Field label="Subject" />
          <label className="grid gap-2 text-sm font-bold text-slate-700">
            Message
            <textarea placeholder="Write your message..." className="min-h-40 rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
          </label>
          <button className="rounded-full bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700">Send Message</button>
        </form>
      </section>
    </div>
  );
}

function InfoBox({ label, value }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-sm font-black text-slate-950">{label}</p>
      <p className="mt-2 text-sm font-semibold text-slate-500">{value}</p>
    </div>
  );
}
