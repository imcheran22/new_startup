import { publicEnv } from "@/lib/public-env";

/**
 * What the site shows when core configuration is missing.
 *
 * Without this, a deployment whose environment variables are not set yet
 * answers requests with a 500 (no database) or an opaque OAuth error (no
 * AUTH_SECRET), neither of which names the cause. This renders instead —
 * self-contained, no database, no session — and names the remedy. It
 * disappears on its own the moment the missing variable is set.
 */

const CODE_STYLE: React.CSSProperties = {
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  fontSize: "0.9em",
  background: "#f5f5f4",
  padding: "0.05rem 0.3rem",
  borderRadius: "0.25rem",
};

function DatabaseSteps() {
  return (
    <>
      <li>
        Create a free Postgres database at <strong>neon.tech</strong>. From{" "}
        <strong>Connect</strong>, copy the <strong>pooled</strong> string (its
        host contains <code style={CODE_STYLE}>-pooler</code>) and the{" "}
        <strong>direct</strong> one (the same string without{" "}
        <code style={CODE_STYLE}>-pooler</code>).
      </li>
      <li>
        In Vercel, open <strong>Settings → Environment Variables</strong> and
        add <code style={CODE_STYLE}>DATABASE_URL</code> (pooled),{" "}
        <code style={CODE_STYLE}>DIRECT_DATABASE_URL</code> (direct) and{" "}
        <code style={CODE_STYLE}>AUTH_SECRET</code> (any 32+ random characters).
      </li>
      <li>
        Tick <strong>every</strong> environment — Production, Preview and
        Development. A deployment from any branch other than your production
        branch is a Preview build and cannot see a variable scoped to
        Production alone.
      </li>
      <li>
        Redeploy. Migrations run automatically and this screen is replaced by
        the site.
      </li>
    </>
  );
}

function AuthSecretSteps() {
  return (
    <>
      <li>
        The database is connected, but <code style={CODE_STYLE}>AUTH_SECRET</code>{" "}
        is not set — so sign-in cannot work. It is any long random string; 32+
        characters is plenty. Generate one with{" "}
        <code style={CODE_STYLE}>openssl rand -base64 32</code>, or use a
        password generator.
      </li>
      <li>
        In Vercel, open <strong>Settings → Environment Variables</strong> and
        add <code style={CODE_STYLE}>AUTH_SECRET</code> with that value.
      </li>
      <li>
        Tick <strong>every</strong> environment — Production, Preview and
        Development. If it is scoped to Preview only, the live Production site
        cannot see it, which is the most common reason this screen persists.
      </li>
      <li>Redeploy. This screen is replaced by the site.</li>
    </>
  );
}

export function SetupRequired({
  reason = "database",
}: {
  reason?: "database" | "auth-secret";
}) {
  const isAuthSecret = reason === "auth-secret";

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1.25rem",
        fontFamily:
          "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
        background: "#faf8f5",
        color: "#1c1917",
      }}
    >
      <div style={{ maxWidth: "40rem", width: "100%" }}>
        <p
          style={{
            fontSize: "0.75rem",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#78716c",
            margin: "0 0 0.5rem",
          }}
        >
          {publicEnv.appName}
        </p>

        <h1
          style={{
            fontSize: "1.75rem",
            lineHeight: 1.2,
            margin: "0 0 0.75rem",
            fontWeight: 600,
          }}
        >
          {isAuthSecret
            ? "Almost there — sign-in needs a secret"
            : "Almost there — this site needs a database"}
        </h1>

        <p style={{ margin: "0 0 1.5rem", color: "#57534e", lineHeight: 1.6 }}>
          {isAuthSecret
            ? "The application deployed successfully and the database is connected. It has no AUTH_SECRET yet, so sessions cannot be signed. Set it in your hosting project and redeploy."
            : "The application deployed successfully. It has no database connection string yet, so there is nothing for it to read or write. Set these in your hosting project and redeploy."}
        </p>

        <div
          style={{
            border: "1px solid #e7e5e4",
            borderRadius: "0.75rem",
            background: "#fff",
            padding: "1.25rem",
            marginBottom: "1.5rem",
          }}
        >
          <ol
            style={{
              margin: 0,
              paddingLeft: "1.5rem",
              color: "#44403c",
              lineHeight: 1.7,
              listStyle: "decimal outside",
              display: "flex",
              flexDirection: "column",
              gap: "0.6rem",
            }}
          >
            {isAuthSecret ? <AuthSecretSteps /> : <DatabaseSteps />}
          </ol>
        </div>

        <p style={{ margin: 0, fontSize: "0.875rem", color: "#78716c" }}>
          The full walkthrough, including Google sign-in, is in the
          project&rsquo;s README.
        </p>
      </div>
    </main>
  );
}
