import Link from "next/link";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/layout";
import { requireModerator } from "@/lib/authz";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/pending-members", label: "Approvals" },
  { href: "/admin/members", label: "Members" },
  { href: "/admin/businesses", label: "Businesses" },
  { href: "/admin/reports", label: "Reports" },
];

/**
 * Every /admin page is gated here, in a server component, rather than relying
 * on the proxy. The proxy can be bypassed by a direct request; a layout that
 * awaits `requireModerator` cannot.
 */
export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireModerator("/admin");

  return (
    <Container width="wide" className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 border-b border-line pb-4">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-display text-2xl">Admin</h1>
          <Badge tone="brand">{user.role.toLowerCase()}</Badge>
        </div>

        <nav className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {ADMIN_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-full px-3.5 py-2 text-sm text-text-muted transition-colors hover:bg-bg-subtle hover:text-text"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      {children}
    </Container>
  );
}
