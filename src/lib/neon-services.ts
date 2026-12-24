import "server-only";

export type NeonServiceStatus = {
  postgres: { wired: boolean; source: "DATABASE_URL" | null };
  functions: { wired: boolean; helloUrl: string | null; hostSuffix: string | null };
  realtime: { wired: boolean; url: string | null; secretConfigured: boolean };
};

export function getNeonServices(): NeonServiceStatus {
  const db = process.env.DATABASE_URL;
  const branchId = process.env.NEON_BRANCH_ID;
  const hostSuffix = process.env.NEON_FUNCTION_HOST_SUFFIX;
  const helloUrl = branchId && hostSuffix ? `https://${branchId}-hello${hostSuffix}/` : null;
  const realtimeUrl = process.env.NEON_REALTIME_URL ?? null;

  return {
    postgres: { wired: Boolean(db), source: db ? "DATABASE_URL" : null },
    functions: { wired: Boolean(helloUrl), helloUrl, hostSuffix: hostSuffix ?? null },
    realtime: {
      wired: Boolean(realtimeUrl && process.env.NEON_REALTIME_SECRET),
      url: realtimeUrl,
      secretConfigured: Boolean(process.env.NEON_REALTIME_SECRET),
    },
  };
}
