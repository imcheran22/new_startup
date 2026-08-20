export interface OtpSmsMessage {
  /** E.164 destination, e.g. +919876543210. */
  to: string;
  /** The plaintext one-time code. Never log this outside the mock provider. */
  code: string;
  /** How long the code stays valid, for the message copy. */
  ttlMinutes: number;
}

export interface SmsProvider {
  readonly name: string;
  sendOtp(message: OtpSmsMessage): Promise<void>;
}

export class SmsProviderNotConfiguredError extends Error {
  constructor(provider: string, missing: string[]) {
    super(
      `SMS provider "${provider}" is selected but not configured. Missing: ${missing.join(", ")}`,
    );
    this.name = "SmsProviderNotConfiguredError";
  }
}
