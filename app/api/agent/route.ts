import { appendLog, completeRun, createRun, failRun, getRun, runStore, type RunState } from "@/lib/store";

export const runtime = "nodejs";

function getBaseUrl(req: Request) {
  const vercel = process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  const proto = req.headers.get("x-forwarded-proto") ?? "http";
  const host = req.headers.get("host") ?? "localhost:3000";
  return `${proto}://${host}`;
}

function agentStep(run: RunState) {
  const stepNum = run.step + 1;
  // A simple deterministic "agent" that creates a plan and executes it step by step
  if (stepNum === 1) {
    appendLog(run, `Analyze goal and propose plan...`);
    const plan = [
      "Clarify outcome and constraints",
      "Break goal into actionable steps",
      "Execute steps iteratively",
      "Review results and finalize"
    ];
    appendLog(run, `Initial plan: ${plan.map((p, i) => `${i + 1}. ${p}`).join(" | ")}`);
  } else {
    appendLog(run, `Execute step #${stepNum - 1} of plan for goal: ${run.goal}`);
  }

  run.step = stepNum;

  if (run.step >= run.maxSteps) {
    completeRun(run, `Reached max steps (${run.maxSteps}). Concluding.`);
  }
}

async function fireAndContinue(req: Request, run: RunState) {
  if (run.status !== "running") return;
  const base = getBaseUrl(req);
  const body = {
    runId: run.runId,
    goal: run.goal,
    step: run.step,
    maxSteps: run.maxSteps
  };
  // Fire-and-forget self-invocation; give event loop a beat to dispatch
  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  fetch(`${base}/api/agent`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  }).catch(() => {});
  await new Promise((r) => setTimeout(r, 50));
}

export async function POST(req: Request) {
  try {
    const { runId, goal, maxSteps = 8 } = await req.json();

    let run: RunState | undefined = runId ? getRun(runId) : undefined;
    if (!run) {
      if (!goal || typeof goal !== "string") {
        return new Response(JSON.stringify({ error: "goal is required" }), { status: 400 });
      }
      run = createRun(goal, Math.max(1, Math.min(50, Number(maxSteps) || 8)));
      appendLog(run, "Starting self-calling loop...");
    }

    if (run.status === "running") {
      agentStep(run);
      if (run.status === "running") {
        await fireAndContinue(req, run);
      }
    }

    return new Response(
      JSON.stringify({ runId: run.runId, status: run.status, step: run.step, maxSteps: run.maxSteps }),
      { headers: { "content-type": "application/json" } }
    );
  } catch (e: any) {
    const msg = e?.message ?? String(e);
    return new Response(JSON.stringify({ error: msg }), { status: 500 });
  }
}
