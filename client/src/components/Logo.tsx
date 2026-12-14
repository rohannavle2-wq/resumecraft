import { Link } from 'react-router-dom';

export function Logo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <Link to="/" className="group inline-flex items-center gap-2.5" aria-label="ResumeCraft home">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-navy-900 to-brand-600 shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
          <path d="M7 4.5h7.5L19 9v10.5a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1Z" fill="#fff" opacity=".95" />
          <path d="M14.5 4.5V9H19" fill="#c7d3e8" />
          <rect x="8.5" y="12" width="7" height="1.6" rx=".8" fill="#7c3aed" />
          <rect x="8.5" y="15" width="4.5" height="1.6" rx=".8" fill="#9bafd3" />
        </svg>
      </span>
      {!compact ? (
        <span className={`text-[17px] font-semibold tracking-tight ${light ? 'text-white' : 'text-navy-900'}`}>
          Resume<span className="text-brand-600">Craft</span>
        </span>
      ) : null}
    </Link>
  );
}
