"use client";

import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { isNavItemActive, MEMBER_NAV } from "@/components/shell/nav-items";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar } from "@/components/ui/avatar";
import { buttonClasses } from "@/components/ui/button";
import type { SessionUser } from "@/lib/authz";
import { cn } from "@/lib/utils";

export function TopBar({
  user,
  appName,
  unreadCount = 0,
}: {
  user: SessionUser | null;
  appName: string;
  unreadCount?: number;
}) {
  const pathname = usePathname();
  const isMember = user?.status === "ACTIVE";

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link
          href={isMember ? "/dashboard" : "/"}
          className="font-display text-xl tracking-tight"
        >
          {appName}
        </Link>

        {isMember ? (
          <nav aria-label="Sections" className="ml-6 hidden items-center gap-1 md:flex">
            {MEMBER_NAV.filter((item) => item.href !== "/account").map((item) => {
              const active = isNavItemActive(item, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-brand-soft text-brand"
                      : "text-text-muted hover:bg-bg-subtle hover:text-text",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}

        <div className="ml-auto flex items-center gap-1.5">
          <ThemeToggle />

          {isMember ? (
            <>
              <Link
                href="/messages"
                aria-label={
                  unreadCount > 0
                    ? `Messages, ${unreadCount} unread`
                    : "Messages"
                }
                className="relative grid size-11 place-items-center rounded-full text-text-muted transition-colors hover:bg-bg-subtle hover:text-text"
              >
                <MessageCircle className="size-5" aria-hidden />
                {unreadCount > 0 ? (
                  <span className="absolute top-2 right-2 grid min-w-4 place-items-center rounded-full bg-brand px-1 text-[9px] leading-4 font-semibold text-on-brand">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                ) : null}
              </Link>

              <Link
                href="/account"
                aria-label="Your account"
                className="ml-0.5 hidden md:block"
              >
                <Avatar
                  name={user.name}
                  seed={user.id}
                  src={user.image}
                  size="sm"
                />
              </Link>
            </>
          ) : user ? (
            <Link href="/pending" className={buttonClasses("secondary", "sm")}>
              Your status
            </Link>
          ) : (
            <Link href="/signin" className={buttonClasses("primary", "sm")}>
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
