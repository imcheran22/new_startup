import type {
  Diet,
  EducationLevel,
  IncomeBand,
  MaritalStatus,
  ProfileManagedBy,
  TradeType,
} from "@/generated/prisma/enums";

/**
 * Enum values are shouty database constants; these are what a member reads.
 * Kept in one place so the same value never appears two different ways on
 * two different screens.
 */

export const EDUCATION_LABELS: Record<EducationLevel, string> = {
  SCHOOL: "School",
  DIPLOMA: "Diploma",
  BACHELORS: "Bachelor's degree",
  MASTERS: "Master's degree",
  DOCTORATE: "Doctorate",
  PROFESSIONAL: "Professional qualification",
  OTHER: "Other",
};

export const INCOME_LABELS: Record<IncomeBand, string> = {
  UNDER_3L: "Under ₹3 lakh",
  L3_6: "₹3–6 lakh",
  L6_10: "₹6–10 lakh",
  L10_15: "₹10–15 lakh",
  L15_25: "₹15–25 lakh",
  L25_50: "₹25–50 lakh",
  ABOVE_50L: "Above ₹50 lakh",
  PREFER_NOT_TO_SAY: "Prefers not to say",
};

export const MARITAL_LABELS: Record<MaritalStatus, string> = {
  NEVER_MARRIED: "Never married",
  DIVORCED: "Divorced",
  WIDOWED: "Widowed",
  SEPARATED: "Separated",
};

export const DIET_LABELS: Record<Diet, string> = {
  VEGETARIAN: "Vegetarian",
  EGGETARIAN: "Eggetarian",
  NON_VEGETARIAN: "Non-vegetarian",
  VEGAN: "Vegan",
};

export const MANAGED_BY_LABELS: Record<ProfileManagedBy, string> = {
  SELF: "Managed by self",
  PARENT: "Managed by parent",
  SIBLING: "Managed by sibling",
  RELATIVE: "Managed by a relative",
  GUARDIAN: "Managed by guardian",
};

export const TRADE_TYPE_LABELS: Record<TradeType, string> = {
  SELL: "For sale",
  TRADE: "Open to trade",
  SERVICE: "Service",
};

/** Paise to a readable rupee string. */
export function formatPrice(
  priceMinor: number | null,
  tradeType: TradeType,
): string {
  if (priceMinor === null) {
    return tradeType === "TRADE" ? "Open to trade" : "Price on request";
  }

  const rupees = priceMinor / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(rupees);
}

export function formatHeight(cm: number | null): string | null {
  if (!cm) return null;
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}′${inches}″ (${cm} cm)`;
}

export function ageFrom(dob: Date | null): number | null {
  if (!dob) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - dob.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }
  return age;
}

export function formatRelativeTime(date: Date | null): string {
  if (!date) return "a while ago";

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

export function formatEventDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function photoUrl(photoId: string): string {
  return `/api/photos/${photoId}`;
}

export function listingImageUrl(imageId: string): string {
  return `/api/listing-images/${imageId}`;
}
