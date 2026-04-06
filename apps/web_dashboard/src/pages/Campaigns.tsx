import { useEffect, useState } from "react";
import { api } from "../api";

type Campaign = { id: string; name: string; channel: string; status: string };

export default function Campaigns() {
  const [items, setItems] = useState<Campaign[]>([]);
  const [name, setName] = useState("Broadcast");
  const [channel, setChannel] = useState<"sms" | "whatsapp" | "both">("sms");
  const [body, setBody] = useState("Hello from Southside Realtors.");
  const [err, setErr] = useState<string | null>(null);

  async function refresh() {
    const rows = await api<Campaign[]>("/api/v1/campaigns");
    setItems(rows);
  }

  useEffect(() => {
    refresh().catch(() => setItems([]));
  }, []);

  async function create() {
    setErr(null);
    try {
      await api("/api/v1/campaigns", {
        method: "POST",
        body: JSON.stringify({
          name,
          channel,
          filter: {},
          templateBody: body,
        }),
      });
      await refresh();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed");
    }
  }

  async function queue(id: string) {
    await api(`/api/v1/campaigns/${id}/queue`, { method: "POST", body: "{}" });
    await refresh();
  }

  async function send(id: string) {
    await api(`/api/v1/campaigns/${id}/send`, { method: "POST", body: "{}" });
    await refresh();
  }

  return (
    <div>
      <h1>Campaigns</h1>
      {err && <p style={{ color: "crimson" }}>{err}</p>}
      <div className="card">
        <h3>New campaign</h3>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Channel
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value as typeof channel)}
          >
            <option value="sms">SMS</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="both">Both</option>
          </select>
        </label>
        <label>
          Message
          <textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
        <button type="button" onClick={create}>
          Create
        </button>
      </div>
      <div className="card">
        <h3>Existing</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Channel</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.channel}</td>
                <td>{c.status}</td>
                <td>
                  <button type="button" onClick={() => queue(c.id)}>
                    Queue
                  </button>{" "}
                  <button type="button" onClick={() => send(c.id)}>
                    Send
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
