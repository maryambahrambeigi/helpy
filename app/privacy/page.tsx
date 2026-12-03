"use client";

import Link from "next/link";
import { useHelpy } from "@/components/helpy-context";

export default function PrivacyPage() {
  const { t } = useHelpy();
  return (
    <div className="space-y-4 px-4 py-6">
      <h2 className="text-2xl font-extrabold">{t("privacyTitle")}</h2>
      <p className="text-sm leading-relaxed">{t("privacyBody")}</p>
      <Link href="/account" className="inline-flex font-bold text-primary">
        {t("back")}
      </Link>
    </div>
  );
}
