/** Runs once when the server starts: makes sure the database is ready before the first visit. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { ensureDatabase } = await import("@/db/bootstrap");
  try {
    await ensureDatabase();
  } catch (error) {
    // Keep serving: /api/health retries, and the log explains what to fix.
    console.error("Database setup failed. Check DATABASE_URL.", error);
  }
}
