"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AccountSecurity, signInWithPasskey } from "@/components/account-security";
import { CodeBoxes } from "@/components/code-boxes";
import { useHelpy } from "@/components/helpy-context";
import type { DictKey } from "@/lib/dictionary";
import { cn } from "@/lib/utils";

const ERRORS: Record<string, DictKey> = {
  bad_email: "badEmail",
  password_short: "passwordShort",
  email_taken: "emailTaken",
  bad_credentials: "badCredentials",
  rate_limited: "rateLimited",
  session_unavailable: "sessionUnavailable",
  auth_failed: "authFailed",
  unavailable: "authFailed",
  consent_required: "consentRequired",
  code_invalid: "codeInvalid",
  email_not_configured: "devCode",
  restricted: "restricted",
};

export default function AccountPage() {
  const { t, lang, account, authEnabled, refreshAccount, signOut } = useHelpy();
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(mode === "up" ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          displayName: mode === "up" ? displayName : undefined,
          consent,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(t(ERRORS[data.error ?? ""] ?? "authFailed"));
        return;
      }
      await refreshAccount();
      router.push("/profile");
    } catch {
      setError(t("authFailed"));
    } finally {
      setBusy(false);
    }
  }

  if (account) {
    return (
      <div className="space-y-4 px-4 py-6">
        <h2 className="text-2xl font-extrabold">{account.displayName ?? t("signedIn")}</h2>
        <p dir="ltr" className="text-sm text-muted-foreground">
          {account.email}
        </p>
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("helperCode")}</p>
        <p dir="ltr" className="font-mono text-2xl font-bold tracking-wide">
          {account.helperCode}
        </p>
        <Link href="/profile" className={cn(buttonVariants(), "h-12 w-full text-base font-bold")}>
          {t("yourProfile")}
        </Link>
        <AccountSecurity />
        <Button type="button" variant="outline" className="h-12 w-full bg-white text-base" onClick={() => void signOut()}>
          {t("signOut")}
        </Button>
      </div>
    );
  }

  return (
    <form
      className="space-y-4 px-4 py-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit();
      }}
    >
      <div>
        <h2 className="text-2xl font-extrabold">{mode === "up" ? t("signUp") : t("signIn")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("accountOptional")}</p>
      </div>
      {authEnabled ? null : (
        <p role="alert" className="rounded-2xl bg-[#fff4d6] px-3 py-2 text-sm">
          {t("sessionUnavailable")}
        </p>
      )}
      <div>
        <Label htmlFor="email">{t("email")}</Label>
        <Input
          id="email"
          type="email"
          dir="ltr"
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-2 h-12 bg-white"
        />
      </div>
      <Button
        type="button"
        variant="outline"
        className="h-12 w-full bg-white"
        onClick={() =>
          void fetch("/api/auth/code", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, consent, lang }),
          }).then(async (response) => {
            const data = (await response.json()) as { error?: string };
            if (!response.ok) {
              setCodeSent(false);
              setError(t(ERRORS[data.error ?? ""] ?? "authFailed"));
              return;
            }
            setCode("");
            setCodeSent(true);
            setError("");
            setNotice(t("codeSent"));
          })
        }
      >
        {t("sendCode")}
      </Button>
      {codeSent ? (
        <div className="space-y-2">
          <p className="text-sm font-bold">{t("codeDigits")}</p>
          <p className="text-sm text-muted-foreground">{t("codeHint")}</p>
          <CodeBoxes
            value={code}
            label={t("enterCode")}
            onChange={setCode}
            onComplete={(next) =>
              void fetch("/api/auth/code/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, code: next }),
              }).then(async (response) => {
                const data = (await response.json()) as { error?: string };
                if (!response.ok) {
                  setError(t(ERRORS[data.error ?? ""] ?? "authFailed"));
                  return;
                }
                await refreshAccount();
                router.push("/profile");
              })
            }
          />
        </div>
      ) : null}
      <Button
        type="button"
        variant="outline"
        className="h-12 w-full bg-white"
        onClick={() =>
          void signInWithPasskey()
            .then(async () => {
              await refreshAccount();
              router.push("/profile");
            })
            .catch(() => setError(t("passkeyFailed")))
        }
      >
        {t("passkeySignIn")}
      </Button>
      <div>
        <Label htmlFor="password">{t("password")}</Label>
        <Input
          id="password"
          type="password"
          dir="ltr"
          autoComplete={mode === "up" ? "new-password" : "current-password"}
          minLength={8}
          maxLength={200}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 h-12 bg-white"
        />
      </div>
      {mode === "up" ? (
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input type="checkbox" className="mt-1 size-4" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
          <span>
            {t("consentAccount")}{" "}
            <Link href="/privacy" className="font-bold text-primary">
              {t("privacyNotice")}
            </Link>
          </span>
        </label>
      ) : null}
      {mode === "up" ? (
        <div>
          <Label htmlFor="display-name">
            {t("displayName")} <span className="font-normal text-muted-foreground">({t("optional")})</span>
          </Label>
          <Input
            id="display-name"
            maxLength={60}
            autoComplete="nickname"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            className="mt-2 h-12 bg-white"
          />
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t("displayNameHint")}</p>
          <p className="mt-3 text-sm">
            <Link href="/privacy" className="font-bold text-primary">
              {t("privacyNotice")}
            </Link>
          </p>
        </div>
      ) : null}
      {notice ? <p className="text-sm">{notice}</p> : null}
      {error ? (
        <p role="alert" className="text-sm font-semibold text-[#E30613]">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={busy} className="h-12 w-full text-base font-bold">
        {busy ? t("sending") : mode === "up" ? t("signUp") : t("signIn")}
      </Button>
      <button
        type="button"
        className="w-full text-sm font-bold text-primary"
        onClick={() => {
          setMode(mode === "up" ? "in" : "up");
          setError("");
        }}
      >
        {mode === "up" ? t("haveAccount") : t("needAccount")}
      </button>
    </form>
  );
}
