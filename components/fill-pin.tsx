import { urgencyColor } from "@/lib/format";
import type { Urgency } from "@/lib/types";

export function pinSvg(options: {
  delivered: number;
  needed: number;
  urgency: Urgency;
  sos?: boolean;
  clipId: string;
  selected?: boolean;
  label?: string;
}) {
  const needed = Math.max(0, options.needed);
  const delivered = Math.max(0, options.delivered);
  const pct = options.sos ? 1 : needed === 0 ? 0 : Math.max(0, Math.min(1, delivered / needed));
  const color = urgencyColor(options.urgency, options.sos);
  const label = escapeXml(options.label ?? (options.sos ? "SOS" : `${delivered}/${needed}`));
  const fillHeight = pct <= 0 ? 0 : Math.max(6, pct * 46);
  const fillY = 60 - fillHeight;
  const stroke = options.selected ? 3.5 : 2.4;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="64" viewBox="0 0 56 64" aria-hidden="true">
    <defs>
      <clipPath id="${options.clipId}">
        <path d="M28 9c-10.2 0-18 8-18 18.4C10 40.2 28 60 28 60s18-19.8 18-32.6C46 17 38.2 9 28 9z"/>
      </clipPath>
    </defs>
    <path d="M28 9c-10.2 0-18 8-18 18.4C10 40.2 28 60 28 60s18-19.8 18-32.6C46 17 38.2 9 28 9z" fill="#fff" stroke="${color}" stroke-width="${stroke}"/>
    <g clip-path="url(#${options.clipId})">
      <rect x="0" y="${fillY}" width="56" height="64" fill="${color}"></rect>
    </g>
    <path d="M28 9c-10.2 0-18 8-18 18.4C10 40.2 28 60 28 60s18-19.8 18-32.6C46 17 38.2 9 28 9z" fill="none" stroke="${color}" stroke-width="${stroke}"/>
    <rect x="10" y="24" width="36" height="16" rx="8" fill="#fff"></rect>
    <text x="28" y="35" text-anchor="middle" font-family="Outfit, Vazirmatn, sans-serif" font-size="11" font-weight="800" fill="#1c1917">${label}</text>
    <circle cx="44" cy="12" r="8" fill="#1c1917"></circle>
    <text x="44" y="16" text-anchor="middle" font-family="Outfit, sans-serif" font-size="12" font-weight="800" fill="#fff">i</text>
  </svg>`;
}

function escapeXml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return map[char] ?? char;
  });
}

export function FillPin({
  delivered,
  needed,
  urgency,
  sos = false,
  label,
  className,
}: {
  delivered: number;
  needed: number;
  urgency: Urgency;
  sos?: boolean;
  label?: string;
  className?: string;
}) {
  const clipId = `pin-${delivered}-${needed}-${urgency}-${sos ? "s" : "n"}-${label ?? "x"}`.replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{
        __html: pinSvg({ delivered, needed, urgency, sos, clipId, label }),
      }}
    />
  );
}
