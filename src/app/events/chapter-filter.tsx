"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { Chip, ChipRail } from "@/components/ui/form";

export function ChapterFilter({
  chapters,
}: {
  chapters: { id: string; name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, startTransition] = useTransition();

  const active = params.get("chapter");

  const select = (chapterId: string | null): void => {
    const next = new URLSearchParams(params.toString());
    if (chapterId) next.set("chapter", chapterId);
    else next.delete("chapter");
    startTransition(() => router.push(`${pathname}?${next.toString()}`));
  };

  return (
    <ChipRail>
      <Chip active={!active} onClick={() => select(null)}>
        Everywhere
      </Chip>
      {chapters.map((chapter) => (
        <Chip
          key={chapter.id}
          active={active === chapter.id}
          onClick={() => select(chapter.id)}
        >
          {chapter.name}
        </Chip>
      ))}
    </ChipRail>
  );
}
