"use client";

// Last-resort screen when the root layout itself fails. It brings its own <html>
// and inline styles because globals.css may not have loaded.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f3f5f7", color: "#171b24" }}>
        <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 16, textAlign: "center" }}>
          <div>
            <h1 style={{ fontSize: 24 }}>Something went wrong</h1>
            <p style={{ color: "#6b7280", fontSize: 14 }}>
              The system could not load. Try again.{error.digest ? ` Error code: ${error.digest}` : ""}
            </p>
            <button
              type="button"
              onClick={reset}
              style={{ marginTop: 16, minHeight: 44, padding: "0 20px", border: 0, borderRadius: 999, background: "#c8102e", color: "#fff", fontWeight: 600 }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
