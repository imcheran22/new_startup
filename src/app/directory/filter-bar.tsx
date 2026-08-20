"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { Chip, ChipRail, Input, Select } from "@/components/ui/form";

export function DirectoryFilterBar({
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

  const current = (key: string): string => params.get(key) ?? "";

  const update = (changes: Record<string, string | null>): void => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    startTransition(() => router.push(`${pathname}?${next.toString()}`));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-faint"
            aria-hidden
          />
          <Input
            defaultValue={current("q")}
            placeholder="Search businesses…"
            aria-label="Search businesses"
            className="pl-9"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                update({ q: event.currentTarget.value || null });
              }
            }}
          />
        </div>

        <Select
          value={current("chapter")}
          aria-label="Filter by city"
          className="sm:w-52"
          onChange={(event) => update({ chapter: event.target.value || null })}
        >
          <option value="">Every city</option>
          {chapters.map((chapter) => (
            <option key={chapter.id} value={chapter.id}>
              {chapter.name}
            </option>
          ))}
        </Select>
      </div>

      <ChipRail>
        <Chip
          active={!params.get("category")}
          onClick={() => update({ category: null })}
        >
          All trades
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
    </div>
  );
}
