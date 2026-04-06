import { useMemo, useState } from "react";
import { api } from "../api";

type Agent = {
  userId: string;
  fullName: string;
  leadsAssigned: number;
  tasksCompleted: number;
  attendanceDays: number;
};

export default function Performance() {
  const range = useMemo(() => {
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - 30);
    return { from: from.toISOString(), to: to.toISOString() };
  }, []);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [err, setErr] = useState<string | null>(null);
  async function load() {
    setErr(null);
    try {
      const q = new URLSearchParams({ from: range.from, to: range.to });
      const res = await api<{ agents: Agent[] }>(
        `/api/v1/dashboard/performance?${q}`,
      );
      setAgents(res.agents);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }
  return (
    <div>
      <h1>Performance (30 days)</h1>
      <button type="button" onClick={load}>
        Load
      </button>
      {err && <p style={{ color: "crimson" }}>{err}</p>}
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Agent</th>
              <th>Leads</th>
              <th>Tasks done</th>
              <th>Attendance days</th>
            </tr>
          </thead>
          <tbody>
            {agents.map((a) => (
              <tr key={a.userId}>
                <td>{a.fullName}</td>
                <td>{a.leadsAssigned}</td>
                <td>{a.tasksCompleted}</td>
                <td>{a.attendanceDays}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
