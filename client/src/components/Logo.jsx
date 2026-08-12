export default function Logo({ className = "h-10 w-auto", dark = false }) {
  return (
    <img
      src="/images/logo.png"
      alt="TicketGo"
      className={className}
    />
  );
}
