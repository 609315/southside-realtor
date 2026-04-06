import { randomUUID } from "node:crypto";

/** Best-effort normalize Meta / Forms-style payloads */
export function normalizeMetaLeadPayload(body: unknown): {
  externalId: string;
  fullName: string | null;
  phone: string | null;
  email: string | null;
  projectInterest: string | null;
  raw: unknown;
} {
  const raw = body as Record<string, unknown>;
  const externalId =
    pickStr(raw, ["id", "leadgen_id", "entry_id", "submission_id"]) ??
    randomUUID();
  const fullName =
    pickStr(raw, ["full_name", "fullName", "name"]) ??
    combineName(raw);
  const phone = pickStr(raw, ["phone", "phone_number", "mobile"]);
  const email = pickStr(raw, ["email"]);
  const projectInterest = pickStr(raw, ["project", "project_interest", "Project_Interest"]);
  return { externalId, fullName, phone, email, projectInterest, raw };
}

function pickStr(obj: Record<string, unknown>, keys: string[]): string | null {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number") return String(v);
  }
  const nested = obj.field_data ?? obj.answers;
  if (Array.isArray(nested)) {
    for (const item of nested) {
      if (item && typeof item === "object") {
        const o = item as Record<string, unknown>;
        const name = String(o.name ?? o.key ?? "");
        const val = o.values;
        if (Array.isArray(val) && val[0] && typeof val[0] === "string") {
          const valStr = val[0];
          if (keys.some((k) => name.toLowerCase().includes(k.replace("_", ""))))
            return valStr;
        }
      }
    }
  }
  return null;
}

function combineName(raw: Record<string, unknown>): string | null {
  const f = pickStr(raw, ["first_name", "firstName"]);
  const l = pickStr(raw, ["last_name", "lastName"]);
  if (f && l) return `${f} ${l}`;
  return f ?? l;
}
