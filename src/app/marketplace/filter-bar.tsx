"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Chip, ChipRail, Field, Input, Select } from "@/components/ui/form";

export function MarketplaceFilterBar({
  categories,
  chapters,
}: {
  categories: { id: string; name: string }[];
  chapters: { id: string; name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  const current = (key: string): string => params.get(key) ?? "";

  const update = (changes: Record<string, string | null>): void => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page");
    startTransition(() => router.push(`${pathname}?${next.toString()}`));
  };

  const activeCount = ["chapter", "priceMin", "priceMax", "type", "q"].filter(
    (key) => params.get(key),
  ).length;

  return (
    <div className="flex flex-col gap-3">
      <ChipRail>
        <Chip
          active={!params.get("category")}
          onClick={() => update({ category: null })}
        >
          All
        </Chip>
        {categories.map((category) => (
          <Chip
            key={category.id}
            active={current("category") === category.id}
            onClick={() => update({ category: category.id })}
          >
            {category.name}
          </Chip>
        ))}
      </ChipRail>

      <ChipRail>
        <Chip active={!params.get("type")} onClick={() => update({ type: null })}>
          Everything
        </Chip>
        <Chip
          active={current("type") === "SELL"}
          onClick={() => update({ type: "SELL" })}
        >
          For sale
        </Chip>
        <Chip
          active={current("type") === "TRADE"}
          onClick={() => update({ type: "TRADE" })}
        >
          Trade
        </Chip>
        <Chip
          active={current("type") === "SERVICE"}
          onClick={() => update({ type: "SERVICE" })}
        >
          Services
        </Chip>

        <span className="w-px shrink-0 self-stretch bg-line" aria-hidden />

        <Chip active={open || activeCount > 0} onClick={() => setOpen((v) => !v)}>
          More{activeCount > 0 ? ` · ${activeCount}` : ""}
        </Chip>
      </ChipRail>

      {open ? (
        <div className="grid gap-4 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Search" htmlFor="q">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-faint"
                aria-hidden
              />
              <Input
                id="q"
                defaultValue={current("q")}
                placeholder="Saree, cycle, tuition…"
                className="pl-9"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    update({ q: event.currentTarget.value || null });
                  }
                }}
              />
            </div>
          </Field>

          <Field label="City" htmlFor="chapter">
            <Select
              id="chapter"
              value={current("chapter")}
              onChange={(event) => update({ chapter: event.target.value || null })}
            >
              <option value="">Anywhere</option>
              {chapters.map((chapter) => (
                <option key={chapter.id} value={chapter.id}>
                  {chapter.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Price from (₹)" htmlFor="priceMin">
            <Input
              id="priceMin"
              type="number"
              min={0}
              defaultValue={current("priceMin")}
              onBlur={(event) => update({ priceMin: event.target.value || null })}
            />
          </Field>

          <Field label="Price to (₹)" htmlFor="priceMax">
            <Input
              id="priceMax"
              type="number"
              min={0}
              defaultValue={current("priceMax")}
              onBlur={(event) => update({ priceMax: event.target.value || null })}
            />
          </Field>

          {activeCount > 0 ? (
            <div className="sm:col-span-2 lg:col-span-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  update({
                    chapter: null,
                    priceMin: null,
                    priceMax: null,
                    type: null,
                    q: null,
                  })
                }
              >
                <X className="size-4" aria-hidden />
                Clear filters
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
