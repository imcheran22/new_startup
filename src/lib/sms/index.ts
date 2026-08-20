import { serverEnv } from "@/lib/env";

import { mockSmsProvider } from "./mock";
import { SmsProviderNotConfiguredError, type SmsProvider } from "./types";

export type { OtpSmsMessage, SmsProvider } from "./types";
export { SmsProviderNotConfiguredError } from "./types";

/**
 * Twilio — NOT WIRED UP YET.
 *
 * Awaiting a decision between Twilio and MSG91 before adding a paid
 * dependency. Both stubs are here so switching is an env change plus one
 * implementation, not a refactor.
 *
 * To finish: `npm i twilio`, then post to the Messages API with
 * TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM_NUMBER.
 */
const twilioSmsProvider: SmsProvider = {
  name: "twilio",
  async sendOtp() {
    throw new SmsProviderNotConfiguredError("twilio", [
      "implementation pending provider decision",
    ]);
  },
};

/**
 * MSG91 — NOT WIRED UP YET. See the note on the Twilio stub.
 *
 * To finish: POST to https://control.msg91.com/api/v5/otp with
 * MSG91_AUTH_KEY / MSG91_SENDER_ID / MSG91_TEMPLATE_ID. MSG91 needs a
 * DLT-registered template for Indian numbers.
 */
const msg91SmsProvider: SmsProvider = {
  name: "msg91",
  async sendOtp() {
    throw new SmsProviderNotConfiguredError("msg91", [
      "implementation pending provider decision",
    ]);
  },
};

export function getSmsProvider(): SmsProvider {
  const { SMS_PROVIDER } = serverEnv();

  switch (SMS_PROVIDER) {
    case "twilio":
      return twilioSmsProvider;
    case "msg91":
      return msg91SmsProvider;
    case "mock":
    default:
      return mockSmsProvider;
  }
}
