"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useHelpy } from "@/components/helpy-context";

type Report = { id: string; needId: string; reason: string; details: string; placeEn: string };
type Appeal = { id: string; message: string };

export default function ModeratePage() {
  const { t, account } = useHelpy();
  const [reports, setReports] = useState<Report[]>([]);
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [statement, setStatement] = useState("");
  const [roleEmail, setRoleEmail] = useState("");
  const [role, setRole] = useState("moderator");
  const staff = account?.role === "admin" || account?.role === "moderator";

  async function load() {
    const response = await fetch("/api/moderate", { cache: "no-store" });
    if (!response.ok) return;
    const data = (await response.json()) as { reports: Report[]; appeals: Appeal[] };
    setReports(data.reports);
    setAppeals(data.appeals);
  }

  useEffect(() => {
    if (staff) void load();
  }, [staff]);

  async function act(reportId: string, action: string) {
    const response = await fetch("/api/moderate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, action, statement }),
    });
    if (response.ok) {
      toast.success(t("statement"));
      setStatement("");
      await load();
    }
  }

  if (!staff) {
    return <p className="px-4 py-8 text-sm">{t("restricted")}</p>;
  }

  return (
    <div className="space-y-5 px-4 py-4">
      <h2 className="text-2xl font-extrabold">{t("moderation")}</h2>
      <label className="block text-sm font-bold">
        {t("statement")}
        <textarea className="mt-2 min-h-20 w-full rounded-xl border bg-card p-3 font-normal" value={statement} onChange={(event) => setStatement(event.target.value)} />
      </label>
      {reports.length === 0 ? <p className="text-sm text-muted-foreground">{t("queueEmpty")}</p> : null}
      <ul className="space-y-3">
        {reports.map((item) => (
          <li key={item.id} className="rounded-2xl bg-card p-3">
            <p className="font-bold">{item.placeEn}</p>
            <p className="text-sm">{item.reason}</p>
            <p className="text-sm text-muted-foreground">{item.details}</p>
            <div className="mt-2 flex gap-2">
              <Button type="button" className="h-10" onClick={() => void act(item.id, "remove")}>
                {t("removeContent")}
              </Button>
              <Button type="button" variant="outline" className="h-10" onClick={() => void act(item.id, "dismiss")}>
                {t("close")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <section>
        <h3 className="font-extrabold">{t("appeal")}</h3>
        {appeals.map((item) => (
          <p key={item.id} className="mt-2 rounded-2xl bg-card p-3 text-sm">
            {item.message}
          </p>
        ))}
      </section>
      {account?.role === "admin" ? (
        <form
          className="space-y-2 rounded-2xl bg-card p-3"
          onSubmit={(event) => {
            event.preventDefault();
            void fetch("/api/admin/role", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: roleEmail, role }),
            }).then(() => toast.success(t("makeRole")));
          }}
        >
          <p className="font-bold">{t("makeRole")}</p>
          <input className="h-11 w-full rounded-xl border bg-background px-3" dir="ltr" value={roleEmail} onChange={(event) => setRoleEmail(event.target.value)} aria-label={t("email")} />
          <select className="h-11 w-full rounded-xl border bg-background px-3" value={role} onChange={(event) => setRole(event.target.value)} aria-label={t("makeRole")}>
            <option value="volunteer">{t("volunteer")}</option>
            <option value="hub">{t("hubManager")}</option>
            <option value="moderator">{t("moderator")}</option>
            <option value="admin">{t("adminTools")}</option>
          </select>
          <Button type="submit" className="h-11 w-full">
            {t("makeRole")}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            onClick={() =>
              void fetch("/api/admin/demo", { method: "POST" }).then((response) => {
                if (response.ok) toast.success(t("resetDemoDone"));
              })
            }
          >
            {t("resetDemo")}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
