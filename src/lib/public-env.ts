/**
 * Client-safe configuration.
 *
 * Kept in its own module so that importing it from a client component can
 * never pull the server-side schema (and the secrets it reads) into the
 * browser bundle. Next.js inlines NEXT_PUBLIC_* at build time, which is why
 * these must be written as literal property accesses.
 */
export const publicEnv = {
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "Kulam",
  defaultCountryCode: process.env.NEXT_PUBLIC_DEFAULT_COUNTRY_CODE ?? "+91",
} as const;
