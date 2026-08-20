import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Card, Container, Divider } from "@/components/ui/layout";
import { FormError } from "@/components/ui/form";
import { googleConfigured, phoneOtpEnabled } from "@/lib/auth";
import { getSessionUser } from "@/lib/authz";
import { publicEnv } from "@/lib/public-env";

import { DevSignInPanel } from "./dev-panel";
import { GoogleSignInButton } from "./google-button";
import { SignInForm } from "./signin-form";

export const metadata: Metadata = { title: "Sign in" };

/**
 * Codes come from our own callbacks (`no_account`, `account_blocked`,
 * `unverified_email`) and from Auth.js itself.
 */
const QUERY_MESSAGES: Record<string, string> = {
  no_account:
    "That account is not a member yet. You need an invite from an existing member to join.",
  account_blocked:
    "This account is not active right now. Please contact an admin.",
  unverified_email:
    "Google could not confirm that email address. Try an account with a verified email.",
  AccessDenied: "Sign-in was cancelled or refused.",
  Configuration:
    "Sign-in is not configured on the server yet. Please tell an admin.",
  OAuthAccountNotLinked:
    "That email is already registered through a different sign-in method.",
};

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(raw: string | string[] | undefined): string | undefined {
  if (Array.isArray(raw)) return raw[0];
  return raw;
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  const rawCallback = firstValue(params.callbackUrl);
  const callbackUrl =
    rawCallback && rawCallback.startsWith("/") && !rawCallback.startsWith("//")
      ? rawCallback
      : "/dashboard";

  const code = firstValue(params.code) ?? firstValue(params.error);
  const notice = code ? QUERY_MESSAGES[code] : undefined;

  return (
    <Container width="narrow">
      <Card className="p-6 sm:p-8">
        <h1 className="font-display text-3xl">Sign in to {publicEnv.appName}</h1>
        <p className="mt-2 mb-7 text-sm text-text-muted">
          Members only. Sign in with the account you registered.
        </p>

        {notice ? (
          <div className="mb-5">
            <FormError>{notice}</FormError>
          </div>
        ) : null}

        {googleConfigured ? (
          <GoogleSignInButton callbackUrl={callbackUrl} />
        ) : null}

        {googleConfigured && phoneOtpEnabled ? (
          <div className="my-6">
            <Divider label="or" />
          </div>
        ) : null}

        {phoneOtpEnabled ? <SignInForm callbackUrl={callbackUrl} /> : null}

        {!googleConfigured && !phoneOtpEnabled ? (
          <p className="rounded-xl border border-line bg-bg-subtle px-4 py-3 text-sm text-text-muted">
            No sign-in method is configured yet. Add a Google client id and
            secret to your environment to switch it on.
          </p>
        ) : null}

        <DevSignInPanel callbackUrl={callbackUrl} />

        <p className="mt-7 text-sm text-text-muted">
          Have an invite code?{" "}
          <Link
            href="/invite"
            className="font-medium text-brand underline underline-offset-4"
          >
            Join the community
          </Link>
        </p>
      </Card>
    </Container>
  );
}
