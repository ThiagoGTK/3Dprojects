import Link from "next/link";

/** Logotipo: cubo isométrico em degradê + nome da marca. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`group flex items-center gap-2.5 ${className}`} aria-label="Página inicial">
      <svg viewBox="0 0 64 64" className="size-9 transition-transform duration-500 group-hover:rotate-[30deg]">
        <defs>
          <linearGradient id="logo-g" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#8b5cf6" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <path d="M32 6 54 19v26L32 58 10 45V19z" fill="url(#logo-g)" opacity="0.15" />
        <path d="M32 6 54 19v26L32 58 10 45V19z" fill="none" stroke="url(#logo-g)" strokeWidth="4" strokeLinejoin="round" />
        <path d="M32 32 54 19M32 32v26M32 32 10 19" stroke="url(#logo-g)" strokeWidth="4" strokeLinejoin="round" />
      </svg>
      <span className="text-xl font-extrabold tracking-tight">
        Forja<span className="text-gradient">3D</span>
      </span>
    </Link>
  );
}
