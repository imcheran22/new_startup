import {
  Heart,
  Home,
  Store,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Extra path prefixes that should light this tab up. */
  match?: string[];
}

/**
 * One source of truth for the mobile tab bar and the desktop nav, so the two
 * can never drift apart.
 */
export const MEMBER_NAV: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/matrimony", label: "Matrimony", icon: Heart },
  { href: "/marketplace", label: "Market", icon: Store },
  {
    href: "/community",
    label: "Community",
    icon: Users,
    match: ["/directory", "/events"],
  },
  { href: "/account", label: "You", icon: User },
];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  const prefixes = [item.href, ...(item.match ?? [])];
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
