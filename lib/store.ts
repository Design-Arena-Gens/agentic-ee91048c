export type RunState = {
  runId: string;
  goal: string;
  status: "running" | "completed" | "failed";
  step: number;
  maxSteps: number;
  logs: string[];
  startedAt: string;
  updatedAt: string;
};

const g = globalThis as unknown as { __RUN_STORE__?: Map<string, RunState> };
if (!g.__RUN_STORE__) g.__RUN_STORE__ = new Map<string, RunState>();
export const runStore = g.__RUN_STORE__ as Map<string, RunState>;

export function createRun(goal: string, maxSteps: number): RunState {
  const runId = crypto.randomUUID();
  const now = new Date().toISOString();
  const run: RunState = {
    runId,
    goal,
    status: "running",
    step: 0,
    maxSteps,
    logs: [
      `Run created at ${now}`,
      `Goal: ${goal}`,
      `Max steps: ${maxSteps}`
    ],
    startedAt: now,
    updatedAt: now
  };
  runStore.set(runId, run);
  return run;
}

export function getRun(runId: string): RunState | undefined {
  return runStore.get(runId);
}

export function appendLog(run: RunState, line: string) {
  run.logs.push(line);
  run.updatedAt = new Date().toISOString();
}

export function completeRun(run: RunState, reason: string) {
  appendLog(run, reason);
  run.status = "completed";
}

export function failRun(run: RunState, reason: string) {
  appendLog(run, reason);
  run.status = "failed";
}
