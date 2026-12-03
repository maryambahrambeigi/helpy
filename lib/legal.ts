import type { Lang } from "./types";

export type LegalSection = { heading: string; body: string };

const privacy: Record<Lang, LegalSection[]> = {
  en: [
    {
      heading: "This is a prototype",
      body: "HELPY is a prototype for coordinating disaster aid in Italy. It is not an official emergency service, a public authority, or a hospital. If you are in immediate danger, call 112.",
    },
    {
      heading: "What we store",
      body: "We store only what the service needs: an email and a scrypt password hash or a one-time code if you create an account, an optional display name, an optional phone number, the request category, quantity, description, approximate public location, and the precise location. We do not ask for a national ID number. Do not write diagnoses, symptoms, or medical histories in the description. A category such as medical supplies is enough.",
    },
    {
      heading: "Who can see a precise location",
      body: "The public map moves each pin by about 500 metres. The precise point is shown only to the person who sent the request, a moderator or admin, and a volunteer who has claimed that load.",
    },
    {
      heading: "Why we process it",
      body: "We process account data and requests because you ask us to, with a separate consent checkbox. You can use the map and send a request without an account. Consent for an account is separate from consent for a request.",
    },
    {
      heading: "Cookies and the map",
      body: "HELPY sets only a technical session cookie (httpOnly, used to keep you signed in). We do not use advertising or analytics cookies, so we do not show a cookie banner. Map tiles come from OpenStreetMap. Your browser requests those tiles directly, and that request exposes your IP address to the tile servers.",
    },
    {
      heading: "How long we keep it",
      body: "When a request has been fully delivered, HELPY anonymises it after 12 months: name, phone, photo, free-text note, and the link to your account are removed. You can download a JSON copy of your data or delete your account at any time from your profile. Deleting an account removes your identity from requests and deliveries. The need itself can stay on the map so aid is not forgotten.",
    },
    {
      heading: "Your rights",
      body: "You can access, correct, and erase your data, and you can complain to the Italian data protection authority, the Garante per la protezione dei dati personali (www.garanteprivacy.it). The contact point for this prototype is the address in CONTACT_EMAIL.",
    },
  ],
  it: [
    {
      heading: "Questo è un prototipo",
      body: "HELPY è un prototipo per coordinare gli aiuti in Italia. Non è un servizio di emergenza ufficiale, un'autorità pubblica o un ospedale. Se sei in pericolo immediato, chiama il 112.",
    },
    {
      heading: "Che cosa conserviamo",
      body: "Conserviamo solo ciò che serve: un'email e l'impronta scrypt della password, oppure un codice usa e getta, un nome visibile facoltativo, un telefono facoltativo, la categoria, la quantità, la descrizione, la posizione pubblica approssimativa e la posizione precisa. Non chiediamo il codice fiscale o un documento. Non scrivere diagnosi, sintomi o storie cliniche: basta la categoria, per esempio materiale sanitario.",
    },
    {
      heading: "Chi vede la posizione precisa",
      body: "La mappa pubblica sposta ogni pin di circa 500 metri. Il punto preciso è visibile solo a chi ha inviato la richiesta, a un moderatore o admin, e al volontario che ha preso in carico quel carico.",
    },
    {
      heading: "Perché li trattiamo",
      body: "Trattiamo i dati dell'account e le richieste perché ce lo chiedi, con una casella di consenso separata. Puoi usare la mappa e inviare una richiesta senza account. Il consenso per l'account è distinto dal consenso per la richiesta.",
    },
    {
      heading: "Cookie e mappa",
      body: "HELPY imposta solo un cookie tecnico di sessione (httpOnly, per restare connessi). Non usiamo cookie di pubblicità o di analisi, quindi non mostriamo un banner. Le tessere della mappa arrivano da OpenStreetMap. Il browser le richiede direttamente e quell'indirizzo IP è visibile ai server delle tessere.",
    },
    {
      heading: "Per quanto tempo",
      body: "Quando una richiesta è stata consegnata per intero, HELPY la anonimizza dopo 12 mesi: nome, telefono, foto, testo libero e il legame con l'account vengono tolti. Dal profilo puoi scaricare un JSON o eliminare l'account in qualsiasi momento. L'eliminazione toglie la tua identità da richieste e consegne. Il bisogno può restare sulla mappa, così l'aiuto non si dimentica.",
    },
    {
      heading: "I tuoi diritti",
      body: "Puoi accedere, rettificare e cancellare i dati, e puoi reclamare al Garante per la protezione dei dati personali (www.garanteprivacy.it). Il punto di contatto di questo prototipo è l'indirizzo in CONTACT_EMAIL.",
    },
  ],
  fa: [
    {
      heading: "این یک نمونهٔ اولیه است",
      body: "هلپی نمونه‌ای برای هماهنگی کمک در ایتالیا است. خدمت رسمی امداد، نهاد عمومی یا بیمارستان نیست. اگر در خطر فوری هستید با ۱۱۲ تماس بگیرید.",
    },
    {
      heading: "چه چیزی ذخیره می‌شود",
      body: "فقط آنچه لازم است: ایمیل و چکیدهٔ گذرواژه با اسکریپت، یا یک رمز یک‌بارمصرف، نام نمایشی اختیاری، تلفن اختیاری، دسته، تعداد، توضیح، موقعیت تقریبی عمومی و موقعیت دقیق. کد ملی یا مدرک هویتی نمی‌پرسیم. تشخیص، علامت یا سابقهٔ درمانی ننویسید. انتخاب دسته کافی است.",
    },
    {
      heading: "چه کسی موقعیت دقیق را می‌بیند",
      body: "نقشهٔ عمومی هر پین را حدود ۵۰۰ متر جابه‌جا می‌کند. نقطهٔ دقیق فقط برای فرستنده، ناظر یا مدیر، و همیاری که آن بار را برداشته دیده می‌شود.",
    },
    {
      heading: "چرا پردازش می‌شود",
      body: "داده‌های حساب و درخواست را چون خودتان می‌خواهید پردازش می‌کنیم، با یک تأیید جدا. بدون حساب هم می‌توانید نقشه را ببینید و درخواست بفرستید.",
    },
    {
      heading: "کوکی و نقشه",
      body: "هلپی فقط یک کوکی فنی نشست می‌گذارد تا وارد بمانید. کوکی تبلیغاتی یا تحلیلی نداریم و بنر رضایت کوکی نشان نمی‌دهیم. کاشی‌های نقشه از اوپن‌استریت‌مپ می‌آیند و درخواست آن‌ها نشانی آی‌پی شما را به سرور کاشی نشان می‌دهد.",
    },
    {
      heading: "مدت نگهداری",
      body: "وقتی درخواستی کامل تحویل شد، پس از ۱۲ ماه ناشناس می‌شود: نام، تلفن، عکس، متن آزاد و پیوند به حساب پاک می‌شود. از نمایه می‌توانید داده را به صورت جیسون بگیرید یا حساب را حذف کنید.",
    },
    {
      heading: "حقوق شما",
      body: "می‌توانید به داده‌ها دسترسی داشته باشید، آن‌ها را اصلاح یا پاک کنید، و به مرجع ایتالیایی حفاظت از داده (Garante) شکایت کنید. نشانی تماس این نمونه در CONTACT_EMAIL است.",
    },
  ],
};

const terms: Record<Lang, LegalSection[]> = {
  en: [
    {
      heading: "Not an emergency service",
      body: "HELPY is a prototype. It does not replace 112, the fire service, the police, or medical care. If you are in immediate danger, call 112 before you open this app.",
    },
    {
      heading: "Using HELPY",
      body: "You may report a need, confirm one, or volunteer to carry aid. Do not post threats, private data about other people, or health details. Phone numbers are optional. There is no national ID field.",
    },
    {
      heading: "No payments",
      body: "HELPY does not take donations, insurance premiums, or any other payment. A screen marked as a demo donation does not charge euros or any other currency. “I can bring this” is a non-monetary pledge.",
    },
    {
      heading: "Reports and moderation",
      body: "Every request has a Report content button. A person reviews reports. HELPY does not ban anyone automatically because of a score. If we remove a request or restrict an account, we store a statement of reasons and show it to the affected person. You can appeal from your profile. A person reads the appeal.",
    },
    {
      heading: "Contact point",
      body: "The contact point for privacy and content notices is the address in CONTACT_EMAIL. Until the operator sets that variable, use the Report content button and the appeal form.",
    },
  ],
  it: [
    {
      heading: "Non è un servizio di emergenza",
      body: "HELPY è un prototipo. Non sostituisce il 112, i vigili del fuoco, la polizia o le cure mediche. Se sei in pericolo immediato, chiama il 112 prima di aprire l'app.",
    },
    {
      heading: "Uso di HELPY",
      body: "Puoi segnalare un bisogno, confermarne uno o offrirti di portare aiuti. Non pubblicare minacce, dati privati di altre persone o dettagli sanitari. Il telefono è facoltativo. Non c'è un campo per il codice fiscale.",
    },
    {
      heading: "Nessun pagamento",
      body: "HELPY non incassa donazioni, premi assicurativi o altri pagamenti. Una schermata segnata come donazione dimostrativa non addebita euro. «Lo porto io» è un impegno non monetario.",
    },
    {
      heading: "Segnalazioni e moderazione",
      body: "Ogni richiesta ha il pulsante Segnala contenuto. Una persona esamina le segnalazioni. HELPY non blocca nessuno in automatico in base a un punteggio. Se togliamo una richiesta o limitiamo un account, conserviamo una motivazione e la mostriamo alla persona interessata. Puoi fare ricorso dal profilo. Lo legge una persona.",
    },
    {
      heading: "Punto di contatto",
      body: "Il punto di contatto per la privacy e i contenuti è l'indirizzo in CONTACT_EMAIL. Finché l'operatore non imposta quella variabile, usa Segnala contenuto e il modulo di ricorso.",
    },
  ],
  fa: [
    {
      heading: "خدمت امداد نیست",
      body: "هلپی یک نمونهٔ اولیه است. جای ۱۱۲، آتش‌نشانی، پلیس یا درمان را نمی‌گیرد. اگر در خطر فوری هستید، پیش از باز کردن برنامه با ۱۱۲ تماس بگیرید.",
    },
    {
      heading: "استفاده از هلپی",
      body: "می‌توانید نیاز را ثبت کنید، تأیید کنید یا حمل کمک را بپذیرید. تهدید، دادهٔ خصوصی دیگران یا جزئیات درمانی ننویسید. تلفن اختیاری است و کد ملی پرسیده نمی‌شود.",
    },
    {
      heading: "بدون پرداخت",
      body: "هلپی کمک مالی، بیمه یا هیچ پرداختی نمی‌گیرد. صفحهٔ کمک مالی نمایشی یورو کم نمی‌کند. «من می‌آورم» یک تعهد غیرمالی است.",
    },
    {
      heading: "گزارش و نظارت",
      body: "هر درخواست دکمهٔ گزارش محتوا دارد. یک نفر گزارش‌ها را می‌خواند. هلپی کسی را به‌خاطر امتیاز منفی به‌طور خودکار محروم نمی‌کند. اگر درخواستی برداشته شود یا حسابی محدود شود، شرح دلایل ذخیره و به فرد نشان داده می‌شود. از نمایه می‌توانید اعتراض کنید.",
    },
    {
      heading: "نقطهٔ تماس",
      body: "نشانی تماس حریم خصوصی و محتوا در CONTACT_EMAIL است. تا وقتی تنظیم نشده، از گزارش محتوا و فرم اعتراض استفاده کنید.",
    },
  ],
};

export function legalSections(kind: "privacy" | "terms", lang: Lang) {
  return kind === "privacy" ? privacy[lang] : terms[lang];
}
