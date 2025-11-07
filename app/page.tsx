"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type RunState = {
  runId: string;
  goal: string;
  status: "running" | "completed" | "failed";
  step: number;
  maxSteps: number;
  logs: string[];
  startedAt: string;
  updatedAt: string;
};

export default function Page() {
  const [goal, setGoal] = useState("Draft a 4-step plan to learn TypeScript");
  const [maxSteps, setMaxSteps] = useState(6);
  const [runId, setRunId] = useState<string | null>(null);
  const [state, setState] = useState<RunState | null>(null);
  const intervalRef = useRef<number | null>(null);

  const canStart = useMemo(() => goal.trim().length > 0 && maxSteps > 0, [goal, maxSteps]);

  function stopPolling() {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }

  async function startRun() {
    stopPolling();
    setRunId(null);
    setState(null);

    const res = await fetch("/api/agent", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ goal, maxSteps })
    });
    const data = await res.json();
    setRunId(data.runId);

    intervalRef.current = window.setInterval(async () => {
      if (!data.runId) return;
      const r = await fetch(`/api/agent/${data.runId}`);
      const s = await r.json();
      setState(s);
      if (s.status !== "running") {
        stopPolling();
      }
    }, 800);
  }

  useEffect(() => {
    return () => stopPolling();
  }, []);

  return (
    <main>
      <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>Self-Calling AI Agent</h1>
      <p style={{ opacity: 0.8, marginBottom: 24 }}>
        Starts a run, the server processes one step per request and re-invokes itself until completed.
      </p>

      <div style={{ display: 'grid', gap: 12, marginBottom: 16 }}>
        <label style={{ display: 'grid', gap: 6 }}>
          <span style={{ fontSize: 13, opacity: 0.9 }}>Goal</span>
          <textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            rows={3}
            style={{ padding: 12, borderRadius: 8, background: '#0f1720', color: '#e6edf3', border: '1px solid #1f2a37' }}
          />
        </label>
        <label style={{ display: 'grid', gap: 6, width: 200 }}>
          <span style={{ fontSize: 13, opacity: 0.9 }}>Max Steps</span>
          <input
            type="number"
            value={maxSteps}
            onChange={(e) => setMaxSteps(parseInt(e.target.value || '1', 10))}
            min={1}
            max={50}
            style={{ padding: 8, borderRadius: 8, background: '#0f1720', color: '#e6edf3', border: '1px solid #1f2a37' }}
          />
        </label>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={startRun} disabled={!canStart} style={{
            background: '#2563eb',
            color: 'white',
            padding: '10px 14px',
            borderRadius: 8,
            border: 0,
            cursor: canStart ? 'pointer' : 'not-allowed',
            opacity: canStart ? 1 : 0.6
          }}>Start Agent</button>
          {runId && <code style={{ opacity: 0.8 }}>runId: {runId}</code>}
        </div>
      </div>

      <section style={{ marginTop: 18 }}>
        <h2 style={{ fontSize: 18, marginBottom: 8 }}>Run Status</h2>
        <div style={{ border: '1px solid #1f2a37', borderRadius: 8, padding: 12, background: '#0f1720' }}>
          {!state && <div style={{ opacity: 0.6 }}>No run yet. Start the agent.</div>}
          {state && (
            <div style={{ display: 'grid', gap: 8 }}>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                <div><b>Status:</b> <span style={{ color: state.status === 'completed' ? '#22c55e' : state.status === 'failed' ? '#ef4444' : '#e6edf3' }}>{state.status}</span></div>
                <div><b>Step:</b> {state.step}/{state.maxSteps}</div>
                <div><b>Goal:</b> {state.goal}</div>
              </div>
              <div style={{ maxHeight: 360, overflow: 'auto', padding: 8, background: '#0b1220', borderRadius: 6, border: '1px dashed #1f2a37' }}>
                <ol style={{ margin: 0, paddingLeft: 18 }}>
                  {state.logs.map((l, i) => (
                    <li key={i} style={{ marginBottom: 6, whiteSpace: 'pre-wrap' }}>{l}</li>
                  ))}
                </ol>
              </div>
              {state.status !== 'running' && (
                <div style={{ opacity: 0.8 }}>Run finished at {new Date(state.updatedAt).toLocaleTimeString()}.</div>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
