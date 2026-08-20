"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { isNavItemActive, MEMBER_NAV } from "@/components/shell/nav-items";
import { cn } from "@/lib/utils";

/**
 * Mobile tab bar. Fixed to the bottom because that is where thumbs are —
 * a hamburger at the top of a phone screen is a reach and a tap away from
 * everything, and this app lives on phones.
 *
 * Hidden on desktop, where the same destinations sit in the top bar.
 */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="bottom-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-lg md:hidden"
    >
      <ul className="mx-auto flex max-w-lg">
        {MEMBER_NAV.map((item) => {
          const active = isNavItemActive(item, pathname);
          const Icon = item.icon;

          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors",
                  active ? "text-brand" : "text-text-faint",
                )}
              >
                <Icon
                  className="size-6"
                  strokeWidth={active ? 2.4 : 1.8}
                  aria-hidden
                />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
