import "server-only";
import { createClient } from "@supabase/supabase-js";

const tables = ["users", "topics", "topic_members", "prayer_logs"];
const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return new Response(null, { status: 401, headers });
  }

  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  // HEAD executes a bounded read on each table without returning any rows.
  const checks = await Promise.all(
    tables.map(async (table) => {
      const { error, status } = await db
        .from(table)
        .select("id", { head: true })
        .limit(1)
        .abortSignal(AbortSignal.timeout(10000));
      if (error) console.error("Kiểm tra Supabase thất bại", { table, status });
      return !error;
    }),
  );
  const ok = checks.every(Boolean);
  return Response.json(
    { ok, passed: checks.filter(Boolean).length },
    { status: ok ? 200 : 503, headers },
  );
}
