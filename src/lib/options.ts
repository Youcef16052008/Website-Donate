/** Values stored in the database. Labels live in the dictionaries. */
export const SKILLS = [
  "First Aid",
  "Photography",
  "Driving",
  "Logistics",
  "Teaching",
  "Design",
  "Organization",
] as const;
export type Skill = (typeof SKILLS)[number];

export const AVAILABILITY = ["Weekends", "Evenings", "Emergency"] as const;
export type Availability = (typeof AVAILABILITY)[number];

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const GENDERS = ["male", "female"] as const;
export type Gender = (typeof GENDERS)[number];

/** Photos that ship with the app, offered when a mission has no photo of its own. */
export const STOCK_COVERS = [
  "/images/missions/blood-drive.jpg",
  "/images/missions/beach-cleanup.jpg",
  "/images/missions/food-parcels.jpg",
  "/images/missions/tree-planting.jpg",
  "/images/missions/first-aid.jpg",
  "/images/missions/school-painting.jpg",
  "/images/missions/elderly-visit.jpg",
  "/images/missions/study-support.jpg",
  "/images/missions/park-cleanup.jpg",
  "/images/missions/workshop.jpg",
  "/images/missions/tree-planting-misserghin.jpg",
] as const;

export const FALLBACK_COVER: Record<"volunteering" | "citizenship" | "civil_society", string> = {
  volunteering: "/images/missions/food-parcels.jpg",
  citizenship: "/images/missions/park-cleanup.jpg",
  civil_society: "/images/missions/workshop.jpg",
};

export const MEMBER_CODE_PATTERN = /AJAS-[A-Z0-9]{6}/;
export const CERTIFICATE_CODE_PATTERN = /^CERT-AJAS-\d{4}-[A-Z0-9]{5}$/;

/** Accepts "7f3a21", "ajas 7f3a21" or "AJAS-7F3A21". Returns null if it cannot be a code. */
export function normalizeMemberCode(input: string): string | null {
  const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = compact.startsWith("AJAS") ? compact.slice(4) : compact;
  return /^[A-Z0-9]{6}$/.test(body) ? `AJAS-${body}` : null;
}

/** Accepts the code with or without dashes and in any case. */
export function normalizeCertificateCode(input: string): string | null {
  const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const match = /^(?:CERT)?(?:AJAS)?(\d{4})([A-Z0-9]{5})$/.exec(compact);
  return match ? `CERT-AJAS-${match[1]}-${match[2]}` : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
