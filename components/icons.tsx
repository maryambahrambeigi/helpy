import type { Category, Urgency } from "@/lib/types";
import { urgencyColor } from "@/lib/format";

export function TruckIcon({ urgency = "high", sos = false }: { urgency?: Urgency; sos?: boolean }) {
  const color = urgencyColor(urgency, sos);
  return (
    <svg width="36" height="28" viewBox="0 0 36 28" aria-hidden="true" className="shrink-0">
      <rect x="1" y="6" width="20" height="13" rx="2.5" fill={color} />
      <path d="M21 10h6.2L31 15.2V19H21V10z" fill="#1c1917" />
      <circle cx="9" cy="21.5" r="3.2" fill="#1c1917" />
      <circle cx="9" cy="21.5" r="1.3" fill="#fff" />
      <circle cx="26" cy="21.5" r="3.2" fill="#1c1917" />
      <circle cx="26" cy="21.5" r="1.3" fill="#fff" />
    </svg>
  );
}

export function LoadIcon() {
  return (
    <svg width="84" height="72" viewBox="0 0 84 72" aria-hidden="true">
      <rect x="6" y="34" width="42" height="20" rx="4" fill="#F5820B" />
      <path d="M48 40h12l10 8v6H48V40z" fill="#E30613" />
      <circle cx="20" cy="58" r="6" fill="#1c1917" />
      <circle cx="20" cy="58" r="2.4" fill="#fff" />
      <circle cx="58" cy="58" r="6" fill="#1c1917" />
      <circle cx="58" cy="58" r="2.4" fill="#fff" />
      <rect x="18" y="18" width="18" height="14" rx="2" fill="#F5C518" />
      <path d="M27 4v12M27 16l-6-6M27 16l6-6" stroke="#1c1917" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function UnloadIcon() {
  return (
    <svg width="84" height="72" viewBox="0 0 84 72" aria-hidden="true">
      <rect x="6" y="34" width="42" height="20" rx="4" fill="#1FBF75" />
      <path d="M48 40h12l10 8v6H48V40z" fill="#0F766E" />
      <circle cx="20" cy="58" r="6" fill="#1c1917" />
      <circle cx="20" cy="58" r="2.4" fill="#fff" />
      <circle cx="58" cy="58" r="6" fill="#1c1917" />
      <circle cx="58" cy="58" r="2.4" fill="#fff" />
      <rect x="22" y="16" width="18" height="14" rx="2" fill="#F5C518" />
      <path d="M31 30V16M31 16l-6 6M31 16l6 6" stroke="#1c1917" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ReportIcon() {
  return (
    <svg width="84" height="72" viewBox="0 0 84 72" aria-hidden="true">
      <rect x="22" y="8" width="40" height="52" rx="6" fill="#3B82F6" />
      <rect x="30" y="4" width="24" height="10" rx="3" fill="#1c1917" />
      <rect x="30" y="22" width="24" height="4" rx="2" fill="#fff" />
      <rect x="30" y="30" width="18" height="4" rx="2" fill="#fff" opacity="0.85" />
      <circle cx="58" cy="50" r="12" fill="#E30613" />
      <path d="M58 44v12M52 50h12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function CargoIcon() {
  return (
    <svg width="84" height="72" viewBox="0 0 84 72" aria-hidden="true">
      <rect x="14" y="30" width="28" height="24" rx="3" fill="#14B8A6" />
      <rect x="30" y="16" width="28" height="24" rx="3" fill="#F5820B" />
      <rect x="42" y="36" width="26" height="22" rx="3" fill="#F5C518" />
      <path d="M20 42h14M36 28h14M48 48h12" stroke="#1c1917" strokeWidth="2" opacity="0.35" />
    </svg>
  );
}

export function MessagesIcon() {
  return (
    <svg width="84" height="72" viewBox="0 0 84 72" aria-hidden="true">
      <rect x="10" y="12" width="40" height="30" rx="10" fill="#8B5CF6" />
      <path d="M18 42l-4 10 14-8" fill="#8B5CF6" />
      <rect x="32" y="26" width="40" height="28" rx="10" fill="#F43F5E" />
      <path d="M62 54l8 8-16-6" fill="#F43F5E" />
      <rect x="18" y="22" width="18" height="3" rx="1.5" fill="#fff" />
      <rect x="40" y="36" width="20" height="3" rx="1.5" fill="#fff" />
    </svg>
  );
}

export function StatusIcon() {
  return (
    <svg width="84" height="72" viewBox="0 0 84 72" aria-hidden="true">
      <rect x="14" y="10" width="56" height="50" rx="8" fill="#F5C518" />
      <rect x="24" y="40" width="8" height="12" rx="2" fill="#1c1917" />
      <rect x="38" y="30" width="8" height="22" rx="2" fill="#F5820B" />
      <rect x="52" y="20" width="8" height="32" rx="2" fill="#E30613" />
    </svg>
  );
}

export function CategoryGlyph({ category }: { category: Category }) {
  const common = { width: 36, height: 36, viewBox: "0 0 36 36", "aria-hidden": true as const };
  if (category === "medical") {
    return (
      <svg {...common}>
        <rect x="4" y="4" width="28" height="28" rx="8" fill="#E30613" />
        <path d="M18 10v16M10 18h16" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (category === "food") {
    return (
      <svg {...common}>
        <rect x="4" y="4" width="28" height="28" rx="8" fill="#F5820B" />
        <path d="M10 16h16c0 6-3 10-8 10s-8-4-8-10z" fill="#fff" />
        <path d="M18 12v-2" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (category === "water") {
    return (
      <svg {...common}>
        <rect x="4" y="4" width="28" height="28" rx="8" fill="#0EA5E9" />
        <path d="M18 8c4 5 7 8 7 12a7 7 0 1 1-14 0c0-4 3-7 7-12z" fill="#fff" />
      </svg>
    );
  }
  if (category === "heating") {
    return (
      <svg {...common}>
        <rect x="4" y="4" width="28" height="28" rx="8" fill="#E6B000" />
        <path d="M8 22c4-2 4-6 8-8 0 4 2 6 6 6 2-4 1-8 4-10-1 8 0 12-4 14H10c-2-1-2-2-2-2z" fill="#fff" />
      </svg>
    );
  }
  if (category === "shelter") {
    return (
      <svg {...common}>
        <rect x="4" y="4" width="28" height="28" rx="8" fill="#7C3AED" />
        <path d="M8 20 18 10l10 10v8H8v-8z" fill="#fff" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="4" y="4" width="28" height="28" rx="8" fill="#57534E" />
      <circle cx="13" cy="16" r="2" fill="#fff" />
      <circle cx="18" cy="16" r="2" fill="#fff" />
      <circle cx="23" cy="16" r="2" fill="#fff" />
    </svg>
  );
}
