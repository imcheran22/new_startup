import { publicEnv } from "@/lib/public-env";

/**
 * What the site shows when no database is configured.
 *
 * Without this, a deployment whose environment variables are not set yet
 * answers every request with a 500 and a stack trace, because the first thing
 * any page does is query. That is a bad first impression of your own site and
 * it tells you nothing about the cause. This renders instead — self-contained,
 * no database, no session — and names the remedy.
 *
 * It disappears on its own the moment DATABASE_URL is set.
 */
export function SetupRequired() {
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
          Almost there — this site needs a database
        </h1>

        <p style={{ margin: "0 0 1.5rem", color: "#57534e", lineHeight: 1.6 }}>
          The application deployed successfully. It has no database connection
          string yet, so there is nothing for it to read or write. Set these in
          your hosting project and redeploy.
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
              // Stated explicitly: globals.css resets list-style away, and
              // without numbers these four steps read as one paragraph.
              listStyle: "decimal outside",
              display: "flex",
              flexDirection: "column",
              gap: "0.6rem",
            }}
          >
            <li>
              Create a free Postgres database at{" "}
              <strong>neon.tech</strong>. From <strong>Connect</strong>, copy
              the <strong>pooled</strong> string (its host contains{" "}
              <code>-pooler</code>) and the <strong>direct</strong> one (the
              same string without <code>-pooler</code>).
            </li>
            <li>
              In Vercel, open <strong>Settings → Environment Variables</strong>{" "}
              and add <code>DATABASE_URL</code> (pooled),{" "}
              <code>DIRECT_DATABASE_URL</code> (direct) and{" "}
              <code>AUTH_SECRET</code> (any 32+ random characters).
            </li>
            <li>
              Tick <strong>every</strong> environment — Production, Preview and
              Development. A deployment from any branch other than your
              production branch is a Preview build and cannot see a variable
              scoped to Production alone.
            </li>
            <li>
              Redeploy. Migrations run automatically and this screen is
              replaced by the site.
            </li>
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
