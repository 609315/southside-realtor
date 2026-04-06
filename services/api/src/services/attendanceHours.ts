export interface AttendanceSegment {
  clockIn: Date;
  clockOut: Date | null;
  hours: number;
}

/** Pair clock_in / clock_out events into segments; orphan clock_in yields 0 hours until paired. */
export function computeDailySegments(
  events: { event_type: string; occurred_at: Date }[],
): AttendanceSegment[] {
  const sorted = [...events].sort(
    (a, b) => new Date(a.occurred_at).getTime() - new Date(b.occurred_at).getTime(),
  );
  const segments: AttendanceSegment[] = [];
  let openIn: Date | null = null;
  for (const e of sorted) {
    if (e.event_type === "clock_in") {
      if (openIn) {
        segments.push({ clockIn: openIn, clockOut: null, hours: 0 });
      }
      openIn = new Date(e.occurred_at);
    } else if (e.event_type === "clock_out" && openIn) {
      const out = new Date(e.occurred_at);
      const hours = Math.max(0, (out.getTime() - openIn.getTime()) / 3_600_000);
      segments.push({ clockIn: openIn, clockOut: out, hours });
      openIn = null;
    }
  }
  if (openIn) {
    segments.push({ clockIn: openIn, clockOut: null, hours: 0 });
  }
  return segments;
}

export function totalHours(segments: AttendanceSegment[]): number {
  return segments.reduce((s, x) => s + x.hours, 0);
}
