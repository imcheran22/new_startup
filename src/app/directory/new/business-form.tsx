"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { buttonClasses } from "@/components/ui/button";
import {
  Field,
  FormError,
  Input,
  Select,
  Textarea,
} from "@/components/ui/form";
import { Card } from "@/components/ui/layout";
import {
  submitBusinessAction,
  type BusinessFormState,
} from "@/lib/actions/community";

const initialState: BusinessFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClasses("primary", "lg")}
    >
      {pending ? "Submitting…" : "Submit for review"}
    </button>
  );
}

export function BusinessForm({
  categories,
  chapters,
}: {
  categories: { id: string; name: string }[];
  chapters: { id: string; name: string }[];
}) {
  const [state, formAction] = useActionState(submitBusinessAction, initialState);

  if (state.saved) {
    return (
      <Card className="flex flex-col items-start gap-3">
        <h2 className="font-display text-2xl">Sent for review</h2>
        <p className="text-sm text-text-muted">
          An admin will check the details and publish it to the directory.
          You will see it listed once that happens.
        </p>
        <Link href="/directory" className={buttonClasses("secondary")}>
          Back to the directory
        </Link>
      </Card>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <Card className="flex flex-col gap-5">
        <Field label="Business name" htmlFor="name" required>
          <Input id="name" name="name" required minLength={2} maxLength={120} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Trade" htmlFor="categoryId" required>
            <Select id="categoryId" name="categoryId" required defaultValue="">
              <option value="" disabled>
                Choose one
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="City / chapter" htmlFor="chapterId">
            <Select id="chapterId" name="chapterId" defaultValue="">
              <option value="">Not specified</option>
              {chapters.map((chapter) => (
                <option key={chapter.id} value={chapter.id}>
                  {chapter.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field
          label="What do you do?"
          htmlFor="description"
          hint="A few lines. What you offer, how long you have been going."
        >
          <Textarea id="description" name="description" rows={4} maxLength={1000} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Phone" htmlFor="phone">
            <Input id="phone" name="phone" type="tel" maxLength={20} />
          </Field>

          <Field label="Email" htmlFor="email">
            <Input id="email" name="email" type="email" maxLength={200} />
          </Field>

          <Field label="Website" htmlFor="website">
            <Input
              id="website"
              name="website"
              type="url"
              maxLength={200}
              placeholder="https://"
            />
          </Field>

          <Field label="Address" htmlFor="address">
            <Input id="address" name="address" maxLength={300} />
          </Field>
        </div>

        <FormError>{state.error}</FormError>
      </Card>

      <div className="flex justify-end">
        <SubmitButton />
      </div>
    </form>
  );
}
