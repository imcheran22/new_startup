"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Chip, ChipRail, Field, Input, Select } from "@/components/ui/form";
import { EDUCATION_LABELS } from "@/lib/display";

/**
 * Filters live in the URL rather than component state, so a filtered view can
 * be shared, bookmarked and restored by the back button — and so the server
 * component above does the querying.
 */
export function MatrimonyFilterBar({
  chapters,
  subCommunities,
}: {
  chapters: { id: string; name: string }[];
  subCommunities: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  const current = (key: string): string => params.get(key) ?? "";

  const update = (changes: Record<string, string | null>): void => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    // Any filter change starts again from page one.
    next.delete("page");
    startTransition(() => {
      router.push(`${pathname}?${next.toString()}`);
    });
  };

  const activeCount = ["ageMin", "ageMax", "education", "subCommunity", "chapter", "q"]
    .filter((key) => params.get(key))
    .length;

  return (
    <div className="flex flex-col gap-3">
      <ChipRail>
        <Chip
          active={!params.get("gender")}
          onClick={() => update({ gender: null })}
        >
          Suggested
        </Chip>
        <Chip
          active={current("gender") === "FEMALE"}
          onClick={() => update({ gender: "FEMALE" })}
        >
          Brides
        </Chip>
        <Chip
          active={current("gender") === "MALE"}
          onClick={() => update({ gender: "MALE" })}
        >
          Grooms
        </Chip>
        <Chip
          active={current("gender") === "ANY"}
          onClick={() => update({ gender: "ANY" })}
        >
          Everyone
        </Chip>

        <span className="w-px shrink-0 self-stretch bg-line" aria-hidden />

        <Chip active={open || activeCount > 0} onClick={() => setOpen((v) => !v)}>
          Filters{activeCount > 0 ? ` · ${activeCount}` : ""}
        </Chip>
      </ChipRail>

      {open ? (
        <div className="grid gap-4 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Search" htmlFor="q" hint="Name, profession or education">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-faint"
                aria-hidden
              />
              <Input
                id="q"
                defaultValue={current("q")}
                placeholder="Doctor, Chennai, B.E…"
                className="pl-9"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    update({ q: event.currentTarget.value || null });
                  }
                }}
              />
            </div>
          </Field>

          <Field label="Age range" htmlFor="ageMin">
            <div className="flex items-center gap-2">
              <Input
                id="ageMin"
                type="number"
                min={18}
                max={80}
                placeholder="From"
                defaultValue={current("ageMin")}
                onBlur={(event) => update({ ageMin: event.target.value || null })}
              />
              <span className="text-text-faint">–</span>
              <Input
                type="number"
                min={18}
                max={80}
                placeholder="To"
                defaultValue={current("ageMax")}
                onBlur={(event) => update({ ageMax: event.target.value || null })}
              />
            </div>
          </Field>

          <Field label="Education" htmlFor="education">
            <Select
              id="education"
              value={current("education")}
              onChange={(event) => update({ education: event.target.value || null })}
            >
              <option value="">Any</option>
              {Object.entries(EDUCATION_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Community" htmlFor="subCommunity">
            <Select
              id="subCommunity"
              value={current("subCommunity")}
              onChange={(event) =>
                update({ subCommunity: event.target.value || null })
              }
            >
              <option value="">Any</option>
              {subCommunities.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="City / chapter" htmlFor="chapter">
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

          <div className="flex items-end">
            <Button
              variant="ghost"
              size="sm"
              disabled={pending || activeCount === 0}
              onClick={() =>
                update({
                  ageMin: null,
                  ageMax: null,
                  education: null,
                  subCommunity: null,
                  chapter: null,
                  q: null,
                })
              }
            >
              <X className="size-4" aria-hidden />
              Clear filters
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
