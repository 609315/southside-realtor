import { useMemo, useState } from "react";
import { api } from "../api";

type Row = {
  userId: string;
  fullName: string;
  totalHours: number;
};

export default function AttendanceReport() {
  const range = useMemo(() => {
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - 7);
    return { from: from.toISOString(), to: to.toISOString() };
  }, []);
  const [data, setData] = useState<Row[]>([]);
  const [err, setErr] = useState<string | null>(null);
  async function load() {
    setErr(null);
    try {
      const q = new URLSearchParams({
        from: range.from,
        to: range.to,
      });
      const rows = await api<Row[]>(`/api/v1/attendance/report?${q}`);
      setData(rows);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }
  return (
    <div>
      <h1>Attendance (last 7 days)</h1>
      <button type="button" onClick={load}>
        Load report
      </button>
      {err && <p style={{ color: "crimson" }}>{err}</p>}
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Agent</th>
              <th>Hours</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.userId}>
                <td>{r.fullName}</td>
                <td>{r.totalHours.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
