import { z } from "zod";

/**
 * Server-side environment. Parsed once, lazily, so that a missing variable
 * fails loudly at first use with a readable message instead of surfacing as
 * `undefined` deep inside a query.
 *
 * Never import this from a client component — it would leak secrets into the
 * browser bundle. Client-visible values live in `publicEnv` below.
 */
const serverSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET must be at least 16 characters"),
  // Only required when AUTH_PHONE_OTP_ENABLED="true"; see lib/otp.ts.
  OTP_HASH_SECRET: z
    .string()
    .min(16, "OTP_HASH_SECRET must be at least 16 characters")
    .optional(),
  AUTH_PHONE_OTP_ENABLED: z
    .enum(["true", "false"])
    .default("false"),
  OTP_TTL_MINUTES: z.coerce.number().int().positive().default(10),
  OTP_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  SMS_PROVIDER: z.enum(["mock", "twilio", "msg91"]).default("mock"),

  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_FROM_NUMBER: z.string().optional(),

  MSG91_AUTH_KEY: z.string().optional(),
  MSG91_SENDER_ID: z.string().optional(),
  MSG91_TEMPLATE_ID: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | null = null;

export function serverEnv(): ServerEnv {
  if (cached) return cached;

  const parsed = serverSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(
      `Invalid environment configuration:\n${issues}\n\nCopy .env.example to .env.local and fill it in.`,
    );
  }

  cached = parsed.data;
  return cached;
}
