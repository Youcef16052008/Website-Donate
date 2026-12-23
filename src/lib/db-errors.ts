/** Name of the unique constraint an insert or update broke, or null for any other error. */
export function violatedConstraint(error: unknown): string | null {
  for (let current = error; current instanceof Error; current = current.cause) {
    const { code, constraint } = current as Error & { code?: string; constraint?: string };
    if (code === "23505") return constraint ?? "unknown";
  }
  return null;
}
