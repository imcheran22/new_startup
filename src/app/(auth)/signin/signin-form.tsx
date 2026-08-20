"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { buttonClasses } from "@/components/ui/button";
import { publicEnv } from "@/lib/public-env";

import { signInAction } from "./actions";
import { initialSignInState } from "./state";

/**
 * The intent always rides on the clicked submit button rather than a hidden
 * field — a hidden `intent` plus a named button would put two `intent`
 * entries in the FormData and the server would read the wrong one.
 */
function SubmitButton({
  value,
  children,
}: {
  value: string;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="intent"
      value={value}
      disabled={pending}
      className={buttonClasses("primary", "lg", "w-full")}
    >
      {pending ? "Please wait…" : children}
    </button>
  );
}

function TextButton({
  value,
  children,
}: {
  value: string;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="intent"
      value={value}
      formNoValidate
      disabled={pending}
      className="text-text-muted underline underline-offset-4 hover:text-text disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function SignInForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, formAction] = useActionState(signInAction, initialSignInState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />

      {state.step === "phone" ? (
        <>
          <div className="flex flex-col gap-2">
            <label htmlFor="phone" className="text-sm font-medium">
              Mobile number
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              autoFocus
              required
              placeholder={`${publicEnv.defaultCountryCode} 98765 43210`}
              className="h-12 w-full rounded-xl border border-line bg-surface px-3.5 text-base"
            />
            <p className="text-xs text-text-muted">
              We will text you a 6-digit code. Standard SMS rates apply.
            </p>
          </div>
          <SubmitButton value="request">Send code</SubmitButton>
        </>
      ) : (
        <>
          <input type="hidden" name="phone" value={state.phone} />
          <div className="flex flex-col gap-2">
            <label htmlFor="code" className="text-sm font-medium">
              6-digit code
            </label>
            <input
              id="code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              autoFocus
              required
              placeholder="000000"
              className="h-12 w-full rounded-xl border border-line bg-surface px-3.5 text-center text-2xl tracking-[0.4em]"
            />
          </div>
          <SubmitButton value="verify">Verify and sign in</SubmitButton>
        </>
      )}

      {state.notice ? (
        <p className="text-sm text-text-muted" role="status">
          {state.notice}
        </p>
      ) : null}

      {state.error ? (
        <p
          className="rounded-xl border border-critical/25 bg-critical-soft px-3.5 py-2.5 text-sm text-critical"
          role="alert"
        >
          {state.error}
        </p>
      ) : null}

      {state.step === "code" ? (
        <div className="flex items-center justify-between text-sm">
          <TextButton value="resend">Resend code</TextButton>
          <TextButton value="change-phone">Use a different number</TextButton>
        </div>
      ) : (
        <p className="text-sm text-text-muted">
          Have an invite code?{" "}
          <Link
            href="/invite"
            className="underline underline-offset-4 hover:text-text"
          >
            Join the community
          </Link>
        </p>
      )}
    </form>
  );
}
