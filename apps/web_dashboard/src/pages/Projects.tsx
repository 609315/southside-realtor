import { useEffect, useState } from "react";
import { api } from "../api";

type Project = { id: string; name: string; slug: string };

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("Sample Project");
  const [slug, setSlug] = useState("sample-project");
  const [err, setErr] = useState<string | null>(null);

  async function refresh() {
    const rows = await api<Project[]>("/api/v1/projects");
    setProjects(rows);
  }

  useEffect(() => {
    refresh().catch(() => setProjects([]));
  }, []);

  async function create() {
    setErr(null);
    try {
      await api("/api/v1/projects", {
        method: "POST",
        body: JSON.stringify({ name, slug }),
      });
      await refresh();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <div>
      <h1>Projects</h1>
      {err && <p style={{ color: "crimson" }}>{err}</p>}
      <div className="card">
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Slug
          <input value={slug} onChange={(e) => setSlug(e.target.value)} />
        </label>
        <button type="button" onClick={create}>
          Add project
        </button>
      </div>
      <div className="card">
        <ul>
          {projects.map((p) => (
            <li key={p.id}>
              {p.name} ({p.slug})
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
