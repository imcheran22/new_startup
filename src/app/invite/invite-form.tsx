"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { buttonClasses } from "@/components/ui/button";
import { Field, FormError, Input } from "@/components/ui/form";
import {
  submitInviteCodeAction,
  type InviteCheckState,
} from "@/lib/actions/trust";

const initialState: InviteCheckState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClasses("primary", "lg", "w-full")}
    >
      {pending ? "Checking…" : "Continue"}
    </button>
  );
}

export function InviteCodeForm() {
  const [state, formAction] = useActionState(
    submitInviteCodeAction,
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field
        label="Invite code"
        htmlFor="code"
        required
        hint="Eight characters, from the member who invited you."
      >
        <Input
          id="code"
          name="code"
          required
          autoFocus
          maxLength={12}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          placeholder="ABCD2345"
          className="text-center text-xl tracking-[0.3em] uppercase"
        />
      </Field>

      <FormError>{state.error}</FormError>

      <SubmitButton />
    </form>
  );
}
