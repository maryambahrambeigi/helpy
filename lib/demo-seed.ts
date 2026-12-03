import type { Category, Unit, Urgency } from "./types";

export type DemoClaim = { name: string; qty: number; status: "claimed" | "delivered"; hoursAgo: number };

export type DemoNeed = {
  id: string;
  placeId: string;
  category: Category;
  unit: Unit;
  needed: number;
  delivered: number;
  urgency: Urgency;
  noteEn: string;
  noteIt: string;
  noteFa: string;
  hoursAgo: number;
  isSos?: boolean;
  confirms: number;
  people: number;
  claims: DemoClaim[];
};

export type DemoHub = {
  id: string;
  en: string;
  it: string;
  fa: string;
  lat: number;
  lng: number;
};

/** Labeled central-Italy earthquake scenario. Inserted only when no demo rows exist. */
export const DEMO_NEEDS: DemoNeed[] = [
  {
    id: "demo-amatrice-blankets",
    placeId: "amatrice",
    category: "heating",
    unit: "blankets",
    needed: 18,
    delivered: 12,
    urgency: "high",
    hoursAgo: 30,
    confirms: 7,
    people: 40,
    noteEn: "Families are sleeping in cars. Twelve of eighteen blankets have arrived.",
    noteIt: "Le famiglie dormono in auto. Sono arrivate dodici coperte su diciotto.",
    noteFa: "خانواده‌ها در خودرو می‌خوابند. دوازده پتو از هجده تا رسیده است.",
    claims: [
      { name: "Giulia Ferraro", qty: 12, status: "delivered", hoursAgo: 8 },
      { name: "Luca Benedetti", qty: 4, status: "claimed", hoursAgo: 1 },
    ],
  },
  {
    id: "demo-norcia-water",
    placeId: "norcia",
    category: "water",
    unit: "containers",
    needed: 40,
    delivered: 10,
    urgency: "high",
    hoursAgo: 20,
    confirms: 5,
    people: 70,
    noteEn: "The town fountain is out. A first delivery of containers arrived this morning.",
    noteIt: "La fontana del paese è ferma. Stamattina è arrivato un primo carico di taniche.",
    noteFa: "آب‌نما قطع است. امروز صبح اولین محمولهٔ گالن رسید.",
    claims: [
      { name: "Marco Vitale", qty: 10, status: "delivered", hoursAgo: 6 },
      { name: "Sara Greco", qty: 10, status: "claimed", hoursAgo: 2 },
    ],
  },
  {
    id: "demo-accumoli-kits",
    placeId: "accumoli",
    category: "medical",
    unit: "kits",
    needed: 6,
    delivered: 0,
    urgency: "critical",
    hoursAgo: 8,
    confirms: 4,
    people: 15,
    isSos: true,
    noteEn: "The clinic needs first-aid kits. Do not send personal health information.",
    noteIt: "L'ambulatorio ha bisogno di kit di primo soccorso. Non inviare dati sanitari.",
    noteFa: "درمانگاه به کیت کمک‌های اولیه نیاز دارد. اطلاعات درمانی نفرستید.",
    claims: [{ name: "Elena Costa", qty: 2, status: "claimed", hoursAgo: 1 }],
  },
  {
    id: "demo-arquata-food",
    placeId: "arquata",
    category: "food",
    unit: "rations",
    needed: 30,
    delivered: 0,
    urgency: "high",
    hoursAgo: 18,
    confirms: 3,
    people: 55,
    noteEn: "The road is open in daylight only. No food drop has arrived yet.",
    noteIt: "La strada è aperta solo di giorno. Non è ancora arrivato cibo.",
    noteFa: "جاده فقط در روز باز است. هنوز غذا نرسیده.",
    claims: [],
  },
  {
    id: "demo-pescara-tents",
    placeId: "pescara",
    category: "shelter",
    unit: "tents",
    needed: 10,
    delivered: 9,
    urgency: "medium",
    hoursAgo: 40,
    confirms: 6,
    people: 28,
    noteEn: "One tent is still missing for the last household.",
    noteIt: "Manca ancora una tenda per l'ultima famiglia.",
    noteFa: "هنوز یک چادر برای آخرین خانواده کم است.",
    claims: [
      { name: "Giulia Ferraro", qty: 9, status: "delivered", hoursAgo: 12 },
      { name: "Paolo Neri", qty: 1, status: "claimed", hoursAgo: 3 },
    ],
  },
  {
    id: "demo-castelluccio-heaters",
    placeId: "castelluccio",
    category: "heating",
    unit: "heaters",
    needed: 8,
    delivered: 8,
    urgency: "low",
    hoursAgo: 50,
    confirms: 2,
    people: 20,
    noteEn: "Heaters for the square are covered. Leave this load so it is not sent twice.",
    noteIt: "Le stufe per la piazza sono coperte. Non inviare un secondo carico.",
    noteFa: "بخاری‌های میدان تأمین شده. این بار را دوباره نفرستید.",
    claims: [{ name: "Luca Benedetti", qty: 8, status: "delivered", hoursAgo: 20 }],
  },
];

export const DEMO_HUBS: DemoHub[] = [
  {
    id: "hub-rieti",
    en: "Rieti collection point",
    it: "Punto di raccolta di Rieti",
    fa: "نقطهٔ جمع‌آوری ریتی",
    lat: 42.4044,
    lng: 12.8567,
  },
  {
    id: "hub-ascoli",
    en: "Ascoli Piceno collection point",
    it: "Punto di raccolta di Ascoli Piceno",
    fa: "نقطهٔ جمع‌آوری آسکولی پیچنو",
    lat: 42.8536,
    lng: 13.5749,
  },
];
