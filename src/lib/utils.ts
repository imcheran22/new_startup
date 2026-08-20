import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge conditional class names, with later Tailwind utilities winning. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Normalise a typed phone number to E.164.
 *
 * Deliberately conservative: it strips formatting and applies the default
 * country code when the user omitted one, then requires the result to look
 * like a plausible international number. It is not a full libphonenumber
 * replacement — it is the gate before we spend money sending an SMS.
 */
export function normalisePhone(
  input: string,
  defaultCountryCode = "+91",
): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const digitsOnly = trimmed.replace(/[\s()\-.]/g, "");

  let candidate: string;
  if (digitsOnly.startsWith("+")) {
    candidate = digitsOnly;
  } else if (digitsOnly.startsWith("00")) {
    candidate = `+${digitsOnly.slice(2)}`;
  } else if (/^0\d+$/.test(digitsOnly)) {
    // Local trunk prefix, e.g. 09876543210
    candidate = `${defaultCountryCode}${digitsOnly.slice(1)}`;
  } else {
    candidate = `${defaultCountryCode}${digitsOnly}`;
  }

  return /^\+[1-9]\d{7,14}$/.test(candidate) ? candidate : null;
}

/** "+919876543210" -> "+91 98765 •••••" for display in confirmation copy. */
export function maskPhone(phone: string): string {
  if (phone.length < 6) return phone;
  const visible = phone.slice(0, phone.length - 5);
  return `${visible}•••••`;
}

export function ageFromDob(dob: Date, now: Date = new Date()): number {
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - dob.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }
  return age;
}
