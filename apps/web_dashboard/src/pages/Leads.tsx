import { useEffect, useState } from "react";
import { api } from "../api";

type Lead = Record<string, unknown>;

export default function Leads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    api<Lead[]>("/api/v1/leads")
      .then(setLeads)
      .catch((e) => setErr(String(e.message)));
  }, []);
  return (
    <div>
      <h1>Leads</h1>
      {err && <p style={{ color: "crimson" }}>{err}</p>}
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Status</th>
              <th>Assigned</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((l) => (
              <tr key={String(l.id)}>
                <td>{String(l.full_name ?? "")}</td>
                <td>{String(l.phone ?? "")}</td>
                <td>{String(l.status ?? "")}</td>
                <td>{String(l.assigned_user_id ?? "")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
