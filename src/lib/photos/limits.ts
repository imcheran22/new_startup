/**
 * Shared photo constants and form-state types.
 *
 * Lives outside the server-actions module on purpose: every export from a
 * `"use server"` file must be an async server action, so a plain constant
 * exported from there fails the bundler — and it fails only there. `tsc` and
 * ESLint both accept it, which is what makes this worth its own file rather
 * than a comment.
 */

export const MAX_PROFILE_PHOTOS = 6;

export type PhotoPrivacyValue = "PUBLIC" | "BLURRED" | "MATCH_ONLY";

export const PHOTO_PRIVACY_VALUES: readonly PhotoPrivacyValue[] = [
  "PUBLIC",
  "BLURRED",
  "MATCH_ONLY",
];

export function isPhotoPrivacy(value: string): value is PhotoPrivacyValue {
  return (PHOTO_PRIVACY_VALUES as readonly string[]).includes(value);
}

export type PhotoActionState = {
  error?: string;
  ok?: boolean;
  /**
   * Photos on the profile after this upload. The form uses it as a React key
   * so the file picker remounts — and so clears itself — once a photo lands,
   * rather than being reset from an effect.
   */
  count?: number;
};
