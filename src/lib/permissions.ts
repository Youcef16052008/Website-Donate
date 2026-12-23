import type { AdminRole } from "@/db/schema";

export type Permission = "volunteers" | "missions" | "checkin" | "certificates" | "team";

const granted: Record<AdminRole, Permission[]> = {
  president: ["volunteers", "missions", "checkin", "certificates", "team"],
  coordinator: ["volunteers", "missions", "checkin", "certificates"],
  // The media team prepares missions but never sees phone numbers.
  media: ["missions"],
};

export function can(role: AdminRole, permission: Permission): boolean {
  return granted[role].includes(permission);
}

/** Where each role lands after signing in. */
export function homeFor(role: AdminRole): string {
  return can(role, "volunteers") ? "/admin" : "/admin/missions";
}
