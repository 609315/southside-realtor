/** Shared enums and DTO shapes for API clients (Flutter can mirror manually). */

export type UserRole = "admin" | "manager" | "agent";

export interface UserPublic {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
}

export type AttendanceEventType = "clock_in" | "clock_out";

export interface AttendanceClockBody {
  eventType: AttendanceEventType;
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
}

export type LeadStatus = "new" | "contacted" | "qualified" | "won" | "lost";

export type TaskStatus = "pending" | "in_progress" | "done" | "cancelled";

export type CampaignChannel = "whatsapp" | "sms" | "both";

export type UnitStatus = "available" | "held" | "sold";
