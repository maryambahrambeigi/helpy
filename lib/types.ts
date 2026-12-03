export const CATEGORIES = ["medical", "food", "water", "heating", "shelter", "other"] as const;
export type Category = (typeof CATEGORIES)[number];

export const URGENCIES = ["critical", "high", "medium", "low"] as const;
export type Urgency = (typeof URGENCIES)[number];

export const UNITS = [
  "blankets",
  "heaters",
  "rations",
  "liters",
  "containers",
  "tents",
  "kits",
  "response",
  "units",
] as const;
export type Unit = (typeof UNITS)[number];

export const CATEGORY_UNITS: Record<Category, Unit[]> = {
  medical: ["kits", "response"],
  food: ["rations"],
  water: ["liters", "containers"],
  heating: ["blankets", "heaters"],
  shelter: ["tents"],
  other: ["units", "blankets", "rations", "liters"],
};

export type SortKey = "urgency" | "distance" | "least";
export type Lang = "en" | "it" | "fa";
export type Role = "volunteer" | "hub" | "moderator" | "admin";
export type NeedStatus = "open" | "partial" | "fulfilled";

export type Need = {
  id: string;
  clientId: string | null;
  category: Category;
  unit: Unit;
  quantityNeeded: number;
  quantityDelivered: number;
  quantityClaimed: number;
  urgency: Urgency;
  noteEn: string;
  noteIt: string;
  noteFa: string;
  placeEn: string;
  placeIt: string;
  placeFa: string;
  lat: number;
  lng: number;
  confirmations: number;
  isDemo: boolean;
  isSos: boolean;
  hasPhoto: boolean;
  peopleCount: number | null;
  precise?: boolean;
  removed?: boolean;
  removalReason?: string | null;
  reporterName: string | null;
  reporterPhone: string | null;
  createdAt: string;
  updatedAt: string;
  pending?: boolean;
};

export type Account = {
  id: string;
  email: string;
  displayName: string | null;
  helperCode: string;
  role: Role;
  restricted: boolean;
  restrictionReason: string | null;
};

export type ProfileRequest = {
  id: string;
  category: Category;
  unit: Unit;
  quantityNeeded: number;
  quantityDelivered: number;
  placeEn: string;
  placeFa: string;
  peopleCount: number | null;
  isSos: boolean;
  createdAt: string;
};

export type ProfileDelivery = {
  id: string;
  needId: string;
  placeEn: string;
  placeFa: string;
  quantity: number;
  unit: Unit;
  category: Category;
  deliveredAt: string;
};

export type Claim = {
  id: string;
  needId: string;
  volunteerName: string;
  phone: string | null;
  quantity: number;
  status: "claimed" | "delivered";
  note: string | null;
  createdAt: string;
  deliveredAt: string | null;
  mine: boolean;
};

export type NeedDetail = Need & {
  photo: string | null;
  confirmedByMe: boolean;
  claims: Claim[];
};

export type FeedItem = {
  id: string;
  type: string;
  needId: string | null;
  messageEn: string;
  messageIt: string;
  messageFa: string;
  createdAt: string;
};

export type Hub = {
  id: string;
  nameEn: string;
  nameIt: string;
  nameFa: string;
  lat: number;
  lng: number;
  isDemo: boolean;
};

export type SyncOp =
  | {
      id: string;
      type: "create";
      clientId: string;
      category: Category;
      unit: Unit;
      quantityNeeded: number;
      urgency: Urgency;
      note: string;
      photo: string | null;
      placeEn: string;
      placeIt: string;
      placeFa: string;
      lat: number;
      lng: number;
      reporterName: string | null;
      reporterPhone: string | null;
      peopleCount: number | null;
      deviceId: string;
      consent: boolean;
      isSos: boolean;
    }
  | {
      id: string;
      type: "confirm";
      clientId: string;
      needId?: string;
      needClientId?: string;
      deviceId: string;
      actorName: string | null;
    }
  | {
      id: string;
      type: "claim";
      clientId: string;
      needId?: string;
      needClientId?: string;
      deviceId: string;
      volunteerName: string;
      phone: string | null;
      quantity: number;
      note: string | null;
    }
  | {
      id: string;
      type: "deliver";
      clientId: string;
      claimId?: string;
      claimClientId?: string;
      deviceId: string;
    };

export type SyncResult = {
  id: string;
  ok: boolean;
  error?: string;
  needId?: string;
  claimId?: string;
  confirmations?: number;
  already?: boolean;
  similarNeedId?: string;
};
