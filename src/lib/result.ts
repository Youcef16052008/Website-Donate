/** What every team action returns: success, or a message to show the person who tried. */
export type Result<Data = unknown> =
  | ({ ok: true } & Data)
  | { ok: false; error: string; fields?: Record<string, string> };

export const fail = (error: string, fields?: Record<string, string>) => ({ ok: false as const, error, fields });
