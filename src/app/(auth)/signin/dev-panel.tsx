import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/form";
import { devLoginEnabled } from "@/lib/auth-dev";
import { prisma } from "@/lib/prisma";

import { devSignInAction } from "./actions";

/**
 * Local-only sign-in shortcut. Renders nothing unless every lock in
 * `lib/auth-dev.ts` is open, and the provider it posts to is not registered
 * in production, so this cannot become a back door by accident.
 */
export async function DevSignInPanel({ callbackUrl }: { callbackUrl: string }) {
  if (!devLoginEnabled) return null;

  const [shortcuts, everyone] = await Promise.all([
    prisma.user.findMany({
      where: {
        OR: [{ role: { in: ["ADMIN", "MODERATOR"] } }, { status: "PENDING" }],
      },
      orderBy: [{ role: "asc" }, { name: "asc" }],
      take: 4,
      select: { id: true, name: true, role: true, status: true, image: true },
    }),
    prisma.user.findMany({
      orderBy: [{ status: "asc" }, { name: "asc" }],
      select: { id: true, name: true, role: true, status: true },
    }),
  ]);

  if (everyone.length === 0) return null;

  return (
    <section className="mt-8 rounded-2xl border border-dashed border-line bg-bg-subtle p-4">
      <div className="mb-1 flex items-center gap-2">
        <h2 className="text-sm font-semibold">Local development sign-in</h2>
        <Badge tone="critical">Dev only</Badge>
      </div>
      <p className="mb-4 text-xs text-text-muted">
        Google sign-in is not configured yet. Sign in as any seeded member to
        explore the app. This panel does not exist in a production build.
      </p>

      <ul className="mb-4 flex flex-col gap-1.5">
        {shortcuts.map((option) => (
          <li key={option.id}>
            <form action={devSignInAction}>
              <input type="hidden" name="userId" value={option.id} />
              <input type="hidden" name="callbackUrl" value={callbackUrl} />
              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:border-line-strong"
              >
                <Avatar
                  name={option.name}
                  seed={option.id}
                  src={option.image}
                  size="sm"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {option.name}
                  </span>
                  <span className="block text-xs text-text-muted">
                    {option.role.toLowerCase()} · {option.status.toLowerCase()}
                  </span>
                </span>
              </button>
            </form>
          </li>
        ))}
      </ul>

      <form action={devSignInAction} className="flex flex-col gap-3">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <Field label="Or sign in as anyone" htmlFor="devUserId">
          <Select id="devUserId" name="userId" defaultValue="">
            <option value="" disabled>
              Choose a member ({everyone.length})
            </option>
            {everyone.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name} — {member.role.toLowerCase()} /{" "}
                {member.status.toLowerCase()}
              </option>
            ))}
          </Select>
        </Field>
        <button className={buttonClasses("secondary", "md")}>
          Sign in as selected
        </button>
      </form>
    </section>
  );
}
