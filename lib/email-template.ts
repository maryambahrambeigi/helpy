import type { Lang } from "./types";

type Copy = { subject: string; title: string; body: string; ignore: string; footer: string };

const COPY: Record<Lang, Copy> = {
  en: {
    subject: "Your HELPY sign-in code",
    title: "Sign in to HELPY",
    body: "Enter this code in the app. It expires in 10 minutes and can be used once.",
    ignore: "If you did not ask for this code, you can ignore this email.",
    footer: "HELPY is a prototype for coordinating disaster aid. It is not an emergency service. In danger, call 112.",
  },
  it: {
    subject: "Il tuo codice di accesso HELPY",
    title: "Entra in HELPY",
    body: "Inserisci questo codice nell'app. Scade tra 10 minuti e si usa una sola volta.",
    ignore: "Se non hai chiesto questo codice, ignora questa email.",
    footer: "HELPY è un prototipo per coordinare gli aiuti. Non è un servizio di emergenza. In pericolo, chiama il 112.",
  },
  fa: {
    subject: "رمز ورود هلپی",
    title: "ورود به هلپی",
    body: "این رمز را در برنامه وارد کنید. تا ۱۰ دقیقه معتبر است و فقط یک بار کار می‌کند.",
    ignore: "اگر این رمز را نخواسته‌اید، این ایمیل را نادیده بگیرید.",
    footer: "هلپی یک نمونه برای هماهنگی کمک است و خدمت امداد نیست. در خطر با ۱۱۲ تماس بگیرید.",
  },
};

export function signInEmail(code: string, lang: Lang) {
  const copy = COPY[lang] ?? COPY.en;
  const dir = lang === "fa" ? "rtl" : "ltr";
  const align = lang === "fa" ? "right" : "left";
  const text = `${copy.title}\n\n${code}\n\n${copy.body}\n\n${copy.ignore}\n\n${copy.footer}`;
  const html = `<!doctype html>
<html lang="${lang}" dir="${dir}">
  <body style="margin:0;background:#f6f3ee;font-family:Georgia,sans-serif;color:#1c1917;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f3ee;padding:24px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:16px;padding:28px 24px;">
          <tr><td style="text-align:${align};">
            <p style="margin:0 0 8px;letter-spacing:0.14em;font-weight:700;color:#9f1239;">HELPY</p>
            <h1 style="margin:0 0 12px;font-size:22px;">${copy.title}</h1>
            <p style="margin:0 0 20px;font-size:15px;line-height:1.5;">${copy.body}</p>
            <p style="margin:0 0 20px;font-size:36px;letter-spacing:0.28em;font-weight:700;text-align:center;direction:ltr;">${code}</p>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#57534e;">${copy.ignore}</p>
            <p style="margin:0;font-size:12px;line-height:1.5;color:#78716c;">${copy.footer}</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
  return { subject: copy.subject, text, html };
}
