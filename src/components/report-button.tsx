"use client";

import { Flag } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { buttonClasses } from "@/components/ui/button";
import { Field, FormError, Select, Textarea } from "@/components/ui/form";
import { submitReportAction, type ReportState } from "@/lib/actions/reports";

const initialState: ReportState = {};

const REASONS = [
  ["FAKE_PROFILE", "This looks like a fake profile"],
  ["HARASSMENT", "Harassment or abusive behaviour"],
  ["SCAM", "Attempted scam or fraud"],
  ["SPAM", "Spam"],
  ["INAPPROPRIATE_CONTENT", "Inappropriate content"],
  ["WRONG_INFORMATION", "The information is wrong"],
  ["OTHER", "Something else"],
] as const;

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClasses("critical", "md")}
    >
      {pending ? "Sending…" : "Send report"}
    </button>
  );
}

/**
 * Available on profiles, listings, businesses and conversations. Reports go
 * to the moderator queue rather than doing anything automatically — a report
 * is one member's opinion, not a verdict.
 */
export function ReportButton({
  targetType,
  targetId,
  label = "Report",
}: {
  targetType: "USER" | "PROFILE" | "LISTING" | "MESSAGE" | "BUSINESS" | "EVENT";
  targetId: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction] = useActionState(submitReportAction, initialState);

  if (state.sent) {
    return (
      <p className="text-xs text-text-muted">
        Reported. A moderator will look at it.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs text-text-faint transition-colors hover:text-critical"
      >
        <Flag className="size-3" aria-hidden />
        {label}
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4"
    >
      <input type="hidden" name="targetType" value={targetType} />
      <input type="hidden" name="targetId" value={targetId} />

      <Field label="What is wrong?" htmlFor="reason" required>
        <Select id="reason" name="reason" required defaultValue="">
          <option value="" disabled>
            Choose a reason
          </option>
          {REASONS.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Anything else we should know?" htmlFor="details">
        <Textarea id="details" name="details" rows={3} maxLength={1000} />
      </Field>

      <FormError>{state.error}</FormError>

      <div className="flex gap-2">
        <SubmitButton />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className={buttonClasses("ghost", "md")}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
