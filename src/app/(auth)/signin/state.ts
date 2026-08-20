/**
 * Shared shape for the sign-in form's action state.
 *
 * This deliberately does NOT live in `actions.ts`: every export from a
 * `"use server"` module is turned into a server-action reference, so a plain
 * object exported from there arrives on the client as a reference rather than
 * the value — and the form renders the wrong step.
 */
export interface SignInState {
  step: "phone" | "code";
  /** E.164, carried between steps in a hidden field. */
  phone: string;
  error?: string;
  notice?: string;
}

export const initialSignInState: SignInState = { step: "phone", phone: "" };
