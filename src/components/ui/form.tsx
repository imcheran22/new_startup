import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

const fieldBase =
  "w-full rounded-xl border border-line bg-surface px-3.5 text-text placeholder:text-text-faint transition-colors focus:border-brand focus:outline-none disabled:opacity-50";

export function Field({
  label,
  hint,
  error,
  htmlFor,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-text">
        {label}
        {required ? <span className="ml-0.5 text-brand">*</span> : null}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-critical">{error}</p>
      ) : hint ? (
        <p className="text-xs text-text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldBase, "h-12", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(fieldBase, "min-h-28 resize-y py-3 leading-relaxed", className)}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(fieldBase, "h-12 pr-8", className)} {...props}>
      {children}
    </select>
  );
}

/**
 * Horizontally scrolling filter rail. On a phone this is how you offer eight
 * filters without a dropdown — the same pattern every good mobile app uses.
 */
export function ChipRail({ children }: { children: ReactNode }) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      {children}
    </div>
  );
}

export function Chip({
  active = false,
  className,
  children,
  ...props
}: ComponentProps<"button"> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "shrink-0 rounded-full border px-4 py-2 text-[13px] font-medium whitespace-nowrap transition-colors",
        active
          ? "border-brand bg-brand text-on-brand"
          : "border-line bg-surface text-text-muted hover:border-line-strong hover:text-text",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-xl border border-critical/25 bg-critical-soft px-3.5 py-2.5 text-sm text-critical"
    >
      {children}
    </p>
  );
}

export function FormNotice({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="status"
      className="rounded-xl border border-positive/25 bg-positive-soft px-3.5 py-2.5 text-sm text-positive"
    >
      {children}
    </p>
  );
}
