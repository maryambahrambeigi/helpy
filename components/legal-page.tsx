"use client";

import Link from "next/link";
import { useHelpy } from "@/components/helpy-context";
import { legalSections } from "@/lib/legal";

export function LegalPage({ kind, contact }: { kind: "privacy" | "terms"; contact: string }) {
  const { t, lang } = useHelpy();
  const sections = legalSections(kind, lang);
  return (
    <article className="space-y-5 px-4 py-6">
      <p className="text-xs font-bold uppercase tracking-wide text-primary">{t("prototype")}</p>
      <h2 className="text-2xl font-extrabold">{kind === "privacy" ? t("privacyTitle") : t("terms")}</h2>
      {sections.map((section) => (
        <section key={section.heading}>
          <h3 className="font-extrabold">{section.heading}</h3>
          <p className="mt-1 text-sm leading-relaxed">{section.body.replaceAll("CONTACT_EMAIL", contact || t("reportContent"))}</p>
        </section>
      ))}
      <p className="text-sm">
        <Link href={kind === "privacy" ? "/terms" : "/privacy"} className="font-bold text-primary">
          {kind === "privacy" ? t("terms") : t("privacyNotice")}
        </Link>
      </p>
    </article>
  );
}
