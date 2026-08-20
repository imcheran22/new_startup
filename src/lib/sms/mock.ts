import { maskPhone } from "@/lib/utils";

import type { OtpSmsMessage, SmsProvider } from "./types";

/**
 * Local-development provider. Sends nothing; prints the code to the server
 * console so you can complete a sign-in without spending SMS credits.
 *
 * Guarded so it can never be selected in production — a silent no-op SMS
 * provider in production would lock every real member out.
 */
export const mockSmsProvider: SmsProvider = {
  name: "mock",
  async sendOtp({ to, code, ttlMinutes }: OtpSmsMessage): Promise<void> {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        'SMS_PROVIDER="mock" cannot be used in production. Configure a real provider.',
      );
    }

    console.info(
      `\n[mock-sms] OTP for ${maskPhone(to)} (${to})\n[mock-sms]   code: ${code}\n[mock-sms]   valid for ${ttlMinutes} minutes\n`,
    );
  },
};
