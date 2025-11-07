import { getRun } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: { runId: string } }) {
  const run = getRun(params.runId);
  if (!run) return new Response(JSON.stringify({ error: "not found" }), { status: 404 });
  return new Response(JSON.stringify(run), { headers: { "content-type": "application/json" } });
}
