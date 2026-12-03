"use client";

import Link from "next/link";
import { useHelpy } from "@/components/helpy-context";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const AMOUNTS = [10, 25, 50];

export default function PledgePage() {
  const { t } = useHelpy();
  return (
    <div className="space-y-4 px-4 py-6">
      <p className="text-xs font-bold uppercase tracking-wide text-primary">{t("demo")}</p>
      <h2 className="text-2xl font-extrabold">{t("demoPayTitle")}</h2>
      <p className="text-sm leading-relaxed">{t("demoPayBody")}</p>
      <ul className="grid grid-cols-3 gap-2">
        {AMOUNTS.map((amount) => (
          <li key={amount}>
            <button type="button" disabled className="h-16 w-full rounded-2xl bg-card text-lg font-extrabold">
              €{amount}
            </button>
          </li>
        ))}
      </ul>
      <p className="text-sm font-semibold">{t("noPayment")}</p>
      <Link href="/needs" className={cn(buttonVariants(), "h-12 w-full text-base font-bold")}>
        {t("imBringing")}
      </Link>
    </div>
  );
}
