/**
 * Profile completeness scoring.
 *
 * Lives outside the server-actions module on purpose: every export from a
 * `"use server"` file must be an async server action, so a plain helper
 * exported from there fails the build.
 */

/** The fields that count towards the meter. */
const COMPLETENESS_FIELDS = [
  "education",
  "profession",
  "heightCm",
  "aboutMe",
  "fatherOccupation",
  "motherOccupation",
  "familyNote",
  "prefAgeMin",
  "prefAgeMax",
  "maritalStatus",
  "diet",
  "incomeBand",
] as const;

/** A photo is weighted heavily — profiles without one rarely get replies. */
const PHOTO_WEIGHT = 3;

export function scoreCompleteness(
  values: Record<string, unknown>,
  hasPhoto: boolean,
): number {
  const filled = COMPLETENESS_FIELDS.filter((field) => {
    const value = values[field];
    return value !== null && value !== undefined && value !== "";
  }).length;

  const total = COMPLETENESS_FIELDS.length + PHOTO_WEIGHT;
  const score = filled + (hasPhoto ? PHOTO_WEIGHT : 0);
  return Math.round((score / total) * 100);
}
