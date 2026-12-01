"use client";

import { NeedCard } from "@/components/need-card";
import { useHelpy } from "@/components/helpy-context";
import { remainingOf, sortNeeds } from "@/lib/logic";

export default function LoadPage() {
  const { t, needs, loading } = useHelpy();
  const open = sortNeeds(
    needs.filter((need) => !need.pending && remainingOf(need) > 0),
    "urgency",
    null,
  );
  return (
    <div className="px-4 py-4">
      <h2 className="text-xl font-extrabold">{t("loadCargo")}</h2>
      <p className="mb-3 text-sm text-muted-foreground">{t("loadPageHint")}</p>
      {loading && needs.length === 0 ? <p className="text-sm">{t("loading")}</p> : null}
      {open.length === 0 && !loading ? <p className="text-sm text-muted-foreground">{t("nothingYet")}</p> : null}
      <ul className="space-y-2">
        {open.map((need, index) => (
          <li key={need.id}>
            <NeedCard need={need} index={index} />
          </li>
        ))}
      </ul>
    </div>
  );
}
