"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useHelpy } from "@/components/helpy-context";
import { timeAgo } from "@/lib/format";
import type { FeedItem } from "@/lib/types";

export default function MessagesPage() {
  const { t, lang } = useHelpy();
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stop = false;
    const load = async () => {
      try {
        const response = await fetch("/api/feed?limit=60", { cache: "no-store" });
        if (!response.ok) throw new Error("bad");
        const data = (await response.json()) as { feed: FeedItem[] };
        if (!stop) {
          setFeed(data.feed);
          setFailed(false);
        }
      } catch {
        if (!stop) setFailed(true);
      }
    };
    void load();
    const timer = window.setInterval(load, 4000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div className="px-4 py-4">
      <h2 className="text-xl font-extrabold">{t("messages")}</h2>
      <p className="mb-3 text-sm text-muted-foreground">{t("messagesPageHint")}</p>
      {failed && feed.length === 0 ? <p className="text-sm text-[#E30613]">{t("loadError")}</p> : null}
      {feed.length === 0 && !failed ? <p className="text-sm text-muted-foreground">{t("noMessages")}</p> : null}
      <ul className="space-y-2">
        {feed.map((item) => (
          <li key={item.id}>
            <Link href={item.needId ? `/needs/${item.needId}` : "/map"} className="block rounded-2xl bg-white px-3 py-3">
              <p className="text-sm leading-snug">{lang === "fa" ? item.messageFa : lang === "it" ? item.messageIt : item.messageEn}</p>
              <p className="mt-1 text-xs text-muted-foreground">{timeAgo(item.createdAt, lang)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
