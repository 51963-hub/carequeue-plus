import { Link } from 'react-router-dom';

export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-600 to-sky-600 shadow-[0_6px_18px_rgba(13,148,136,0.35),inset_0_1px_1px_rgba(255,255,255,0.5)] ${className}`}>
      <svg viewBox="0 0 24 24" className="h-1/2 w-1/2" fill="white" aria-hidden>
        <path d="M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z" />
      </svg>
    </span>
  );
}

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex shrink-0 items-center gap-2.5 rounded-xl" aria-label="CareQueue+">
      <LogoMark />
      <span className="hidden text-lg font-extrabold tracking-tight text-slate-800 min-[400px]:inline">
        CareQueue<span className="text-teal-600">+</span>
      </span>
    </Link>
  );
}
