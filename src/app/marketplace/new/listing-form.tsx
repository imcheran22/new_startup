"use client";

import { ImagePlus } from "lucide-react";
import { useActionState, useState } from "react";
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
  createListingAction,
  type ListingFormState,
} from "@/lib/actions/marketplace";
import { TRADE_TYPE_LABELS } from "@/lib/display";

const initialState: ListingFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClasses("primary", "lg")}
    >
      {pending ? "Publishing…" : "Publish listing"}
    </button>
  );
}

export function ListingForm({
  categories,
  chapters,
}: {
  categories: { id: string; name: string }[];
  chapters: { id: string; name: string }[];
}) {
  const [state, formAction] = useActionState(createListingAction, initialState);
  const [tradeType, setTradeType] = useState<"SELL" | "TRADE" | "SERVICE">(
    "SELL",
  );
  const [previews, setPreviews] = useState<string[]>([]);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <Card className="flex flex-col gap-5">
        <Field label="What are you listing?" htmlFor="title" required>
          <Input
            id="title"
            name="title"
            required
            minLength={4}
            maxLength={120}
            placeholder="Kanchipuram silk saree, unworn"
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category" htmlFor="categoryId" required>
            <Select id="categoryId" name="categoryId" required defaultValue="">
              <option value="" disabled>
                Choose a category
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Type" htmlFor="tradeType" required>
            <Select
              id="tradeType"
              name="tradeType"
              value={tradeType}
              onChange={(event) =>
                setTradeType(event.target.value as typeof tradeType)
              }
            >
              {Object.entries(TRADE_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {tradeType === "TRADE" ? (
          <Field
            label="What would you like in exchange?"
            htmlFor="tradeWanted"
            hint="Be specific if you can — it saves everyone messages."
          >
            <Input
              id="tradeWanted"
              name="tradeWanted"
              maxLength={200}
              placeholder="A mixer grinder, or books for class 10"
            />
          </Field>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Price (₹)"
              htmlFor="price"
              hint="Leave blank for 'price on request'."
            >
              <Input
                id="price"
                name="price"
                type="number"
                min={0}
                step="1"
                placeholder="18500"
              />
            </Field>

            <div className="flex items-end pb-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="negotiable"
                  className="size-4 rounded border-line accent-[var(--brand)]"
                />
                Price is negotiable
              </label>
            </div>
          </div>
        )}

        <Field
          label="Description"
          htmlFor="description"
          required
          hint="Condition, age, why you are selling. Honesty is what makes this work."
        >
          <Textarea
            id="description"
            name="description"
            required
            minLength={10}
            maxLength={4000}
            rows={6}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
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

          <Field
            label="Area"
            htmlFor="locationText"
            hint="Roughly where — not your exact address."
          >
            <Input
              id="locationText"
              name="locationText"
              maxLength={120}
              placeholder="Mylapore"
            />
          </Field>
        </div>

        <Field
          label="Photos"
          htmlFor="images"
          hint="Up to four. JPEG, PNG or WebP, 5MB each. Listings with photos get far more interest."
        >
          <label
            htmlFor="images"
            className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-line-strong px-4 py-8 text-center transition-colors hover:bg-bg-subtle"
          >
            <ImagePlus className="size-6 text-text-faint" aria-hidden />
            <span className="text-sm text-text-muted">
              {previews.length > 0
                ? `${previews.length} photo${previews.length === 1 ? "" : "s"} selected`
                : "Tap to choose photos"}
            </span>
            <input
              id="images"
              name="images"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(event) => {
                const files = [...(event.target.files ?? [])].slice(0, 4);
                setPreviews(files.map((file) => URL.createObjectURL(file)));
              }}
            />
          </label>
        </Field>

        {previews.length > 0 ? (
          <div className="grid grid-cols-4 gap-2">
            {previews.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
              <img
                key={src}
                src={src}
                alt=""
                className="aspect-square w-full rounded-xl border border-line object-cover"
              />
            ))}
          </div>
        ) : null}

        <FormError>{state.error}</FormError>
      </Card>

      <div className="flex justify-end">
        <SubmitButton />
      </div>
    </form>
  );
}
