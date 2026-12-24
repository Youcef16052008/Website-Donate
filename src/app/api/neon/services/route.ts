import { getNeonServices } from "@/lib/neon-services";

export async function GET() {
  const services = getNeonServices();

  let hello: { ok: boolean; status?: number; body?: string; error?: string } = { ok: false };
  if (services.functions.helloUrl) {
    try {
      const res = await fetch(services.functions.helloUrl, { cache: "no-store" });
      const body = await res.text();
      hello = { ok: res.ok, status: res.status, body: body.slice(0, 500) };
    } catch (err) {
      hello = { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  } else {
    hello = { ok: false, error: "NEON_FUNCTION_HOST_SUFFIX / NEON_BRANCH_ID missing" };
  }

  let realtime: { ok: boolean; sealed?: boolean; error?: string } = { ok: false };
  if (services.realtime.wired) {
    try {
      const { createRealtime, rawSql } = await import("@neon/realtime/server");
      const secret = process.env.NEON_REALTIME_SECRET!;
      const rt = createRealtime({ secret, db: "neondb" });
      const sealed = await rt.seal({ query: rawSql<{ ok: number }>("SELECT 1 as ok", []) });
      realtime = { ok: Boolean(sealed && (sealed as any).capability), sealed: Boolean(sealed && (sealed as any).capability) };
    } catch (err) {
      realtime = { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  } else {
    realtime = { ok: false, error: "NEON_REALTIME_URL/SECRET missing" };
  }

  return Response.json({
    ok: services.postgres.wired && services.functions.wired && services.realtime.wired && hello.ok && realtime.ok,
    services: {
      postgres: services.postgres,
      functions: { ...services.functions, hello },
      realtime: { ...services.realtime, test: realtime },
    },
  });
}

