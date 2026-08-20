"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { signIn } from "@/lib/auth";
import { publicEnv } from "@/lib/public-env";
import { requestOtp } from "@/lib/otp";
import { maskPhone, normalisePhone } from "@/lib/utils";

import type { SignInState } from "./state";

/** Only same-origin relative paths, so `callbackUrl` cannot be an open redirect. */
function safeCallbackUrl(raw: FormDataEntryValue | null): string {
  if (typeof raw !== "string") return "/dashboard";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

async function clientIp(): Promise<string | undefined> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() ?? undefined;
}

/**
 * Auth.js wraps the error thrown by `authorize`. The custom code we set on
 * OtpSignInError can surface in a couple of places depending on version, so
 * check all of them rather than trusting one shape.
 */
function extractCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const err = error as { code?: unknown; cause?: { err?: { code?: unknown } } };
  if (typeof err.code === "string" && err.code !== "credentials") {
    return err.code;
  }
  const causeCode = err.cause?.err?.code;
  return typeof causeCode === "string" ? causeCode : undefined;
}

const SIGN_IN_ERRORS: Record<string, string> = {
  invalid_code: "That code is not right. Check it and try again.",
  expired: "That code has expired. Ask for a new one.",
  too_many_attempts:
    "Too many wrong attempts. Request a new code and try again.",
  no_account:
    "This number is not registered yet. You need an invite from a member to join.",
  account_blocked:
    "This account is not active. Please contact an admin.",
};

/**
 * Kicks off the Google OAuth redirect. `signIn` signals by throwing a
 * redirect, so there is nothing to return.
 */
export async function googleSignInAction(formData: FormData): Promise<void> {
  const callbackUrl = safeCallbackUrl(formData.get("callbackUrl"));
  await signIn("google", { redirectTo: callbackUrl });
}

/**
 * Local development sign-in. The `dev-login` provider it posts to is only
 * registered when every lock in lib/auth-dev.ts is open, so in production
 * this action fails with an unknown-provider error rather than logging
 * anybody in.
 */
export async function devSignInAction(formData: FormData): Promise<void> {
  const callbackUrl = safeCallbackUrl(formData.get("callbackUrl"));
  const userId = String(formData.get("userId") ?? "");
  if (!userId) return;

  await signIn("dev-login", { userId, redirect: false });
  redirect(callbackUrl);
}

export async function signInAction(
  _prev: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const intent = formData.get("intent");
  const callbackUrl = safeCallbackUrl(formData.get("callbackUrl"));

  // --- step back to editing the phone number ---
  if (intent === "change-phone") {
    return { step: "phone", phone: "" };
  }

  // --- step 1: send a code ---
  if (intent === "request" || intent === "resend") {
    const rawPhone = String(formData.get("phone") ?? "");
    const phone = normalisePhone(rawPhone, publicEnv.defaultCountryCode);

    if (!phone) {
      return {
        step: "phone",
        phone: "",
        error: "Enter a valid mobile number, including the country code.",
      };
    }

    const result = await requestOtp(phone, await clientIp());

    if (!result.ok) {
      if (result.reason === "cooldown") {
        return {
          step: "code",
          phone,
          error: `Please wait ${result.retryAfterSeconds}s before asking for another code.`,
        };
      }
      if (result.reason === "rate_limited") {
        return {
          step: "phone",
          phone: "",
          error:
            "Too many code requests for that number. Try again in a little while.",
        };
      }
      return {
        step: "phone",
        phone: "",
        error: "We could not send the code. Please try again shortly.",
      };
    }

    return {
      step: "code",
      phone,
      notice: `Code sent to ${maskPhone(phone)}.`,
    };
  }

  // --- step 2: verify the code ---
  const phone = String(formData.get("phone") ?? "");
  const code = String(formData.get("code") ?? "").trim();

  if (!/^\d{6}$/.test(code)) {
    return { step: "code", phone, error: "Enter the 6-digit code." };
  }

  try {
    await signIn("phone-otp", { phone, code, redirect: false });
  } catch (error) {
    if (error instanceof AuthError || extractCode(error)) {
      const code = extractCode(error) ?? "invalid_code";
      return {
        step: code === "no_account" ? "phone" : "code",
        phone: code === "no_account" ? "" : phone,
        error: SIGN_IN_ERRORS[code] ?? "Could not sign you in. Try again.",
      };
    }
    throw error;
  }

  // Outside the try — `redirect` signals by throwing.
  redirect(callbackUrl);
}
