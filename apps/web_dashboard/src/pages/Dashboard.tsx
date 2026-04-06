import { useEffect, useState } from "react";
import { api } from "../api";

export default function Dashboard() {
  const [health, setHealth] = useState<string>("…");
  useEffect(() => {
    api<{ ok: boolean }>("/health")
      .then(() => setHealth("API OK"))
      .catch(() => setHealth("API unreachable (start services/api)"));
  }, []);
  return (
    <div>
      <h1>Dashboard</h1>
      <div className="card">
        <p>{health}</p>
        <p>
          Use the sidebar for leads, attendance reports, performance rollups,
          campaigns, and project inventory.
        </p>
      </div>
    </div>
  );
}
