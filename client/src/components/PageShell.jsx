import Logo from "./Logo.jsx";

const pageHero = "/images/image.png";

export default function PageShell({ title, subtitle, children, showHero = true }) {
  return (
    <div className="bg-[#f5f8ff] text-slate-950">
      {showHero && (
        <section className="relative grid min-h-[48vh] place-items-center overflow-hidden px-4 text-center sm:px-6">
          <img src={pageHero} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-slate-950/45" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,23,42,0.18),rgba(15,23,42,0.62))]" />
          <div className="relative z-10 mx-auto max-w-4xl py-20">
            <div className="flex justify-center">
              <Logo className="h-14 w-auto" />
            </div>
            <h1 className="mt-4 text-5xl font-black leading-none text-white sm:text-7xl">{title}</h1>
            {subtitle && <p className="mx-auto mt-6 max-w-2xl text-base font-semibold leading-7 text-blue-50">{subtitle}</p>}
          </div>
        </section>
      )}
      <section className="mx-auto min-h-[calc(100vh-8rem)] max-w-7xl px-4 py-12 sm:px-6">
        {!showHero && (
          <div className="mb-8">
            <Logo className="h-12 w-auto" />
            <h1 className="mt-2 text-4xl font-black text-slate-950 sm:text-5xl">{title}</h1>
            {subtitle && <p className="mt-3 max-w-2xl text-lg leading-8 text-slate-600">{subtitle}</p>}
          </div>
        )}
        {children}
      </section>
    </div>
  );
}
