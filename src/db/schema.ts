import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  customType,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  pgView,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

/* -------------------------------------------------------------------------- */
/* Enums                                                                      */
/* -------------------------------------------------------------------------- */

export const volunteerStatus = pgEnum("volunteer_status", ["pending", "active", "inactive", "blacklisted"]);
export const missionPillar = pgEnum("mission_pillar", ["volunteering", "citizenship", "civil_society"]);
export const missionStatus = pgEnum("mission_status", ["draft", "open", "full", "completed", "cancelled"]);
export const attendanceStatus = pgEnum("attendance_status", ["applied", "confirmed", "attended", "no_show"]);
export const contactChannel = pgEnum("contact_channel", ["phone_call", "whatsapp", "sms"]);
export const callOutcome = pgEnum("call_outcome", [
  "confirmed",
  "no_answer",
  "busy_call_later",
  "declined",
  "wrong_number",
]);
export const adminRole = pgEnum("admin_role", ["president", "coordinator", "media"]);

const bytea = customType<{ data: Buffer }>({
  dataType: () => "bytea",
});

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* -------------------------------------------------------------------------- */
/* Tables                                                                     */
/*                                                                            */
/* Row-level security is enabled on every table with no policies. The app     */
/* connects as the table owner, which bypasses RLS, and enforces access in    */
/* src/lib/auth.ts. Any other database role (for example Supabase's public    */
/* "anon" key) is denied by default, so phone numbers cannot leak that way.   */
/* -------------------------------------------------------------------------- */

export const adminUsers = pgTable("admin_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  role: adminRole("role").notNull().default("coordinator"),
  /** scrypt hash. Null means the account exists but cannot sign in yet. */
  passwordHash: text("password_hash"),
  isSample: boolean("is_sample").notNull().default(false),
  createdAt: createdAt(),
}).enableRLS();

export const volunteers = pgTable(
  "volunteers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    memberCode: text("member_code")
      .notNull()
      .unique()
      .default(sql`('AJAS-' || upper(substring(md5(random()::text) from 1 for 6)))`),
    fullName: text("full_name").notNull(),
    /**
     * Unguessable token behind the shareable read-only card link /card/[token]
     * (ported from volunteer-club-system-blueprint (1).zip). An admin can drop
     * it into a WhatsApp approval message so a new volunteer keeps their QR
     * card in one tap. Never expose it in session payloads — see getMember().
     */
    cardToken: uuid("card_token").notNull().unique().defaultRandom(),
    /** Always normalised to +213XXXXXXXXX. */
    phone: text("phone").notNull().unique(),
    hasWhatsapp: boolean("has_whatsapp").notNull().default(true),
    email: text("email"),
    birthDate: date("birth_date", { mode: "string" }),
    gender: text("gender", { enum: ["male", "female"] }),
    wilaya: text("wilaya").notNull().default("Oran"),
    commune: text("commune").notNull(),
    academicOrJob: text("academic_or_job"),
    skills: text("skills").array().notNull().default(sql`'{}'::text[]`),
    availability: text("availability").array().notNull().default(sql`'{}'::text[]`),
    bloodGroup: text("blood_group", {
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"],
    }),
    status: volunteerStatus("status").notNull().default("pending"),
    totalHours: numeric("total_hours", { precision: 6, scale: 1, mode: "number" }).notNull().default(0),
    internalNotes: text("internal_notes"),
    isSample: boolean("is_sample").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("volunteers_gender_check", sql`${t.gender} in ('male', 'female')`),
    check(
      "volunteers_blood_group_check",
      sql`${t.bloodGroup} in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown')`,
    ),
    index("idx_volunteers_status").on(t.status),
    index("idx_volunteers_commune").on(t.commune),
    index("idx_volunteers_skills").using("gin", t.skills),
    index("idx_volunteers_availability").using("gin", t.availability),
  ],
).enableRLS();

export const missions = pgTable(
  "missions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    titleAr: text("title_ar").notNull(),
    titleEn: text("title_en").notNull(),
    descriptionAr: text("description_ar").notNull(),
    descriptionEn: text("description_en").notNull(),
    pillar: missionPillar("pillar").notNull().default("volunteering"),
    location: text("location").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    spotsNeeded: integer("spots_needed").notNull().default(20),
    hoursValue: numeric("hours_value", { precision: 4, scale: 1, mode: "number" }).notNull().default(4),
    status: missionStatus("status").notNull().default("open"),
    coverImageUrl: text("cover_image_url"),
    createdBy: uuid("created_by").references(() => adminUsers.id, { onDelete: "set null" }),
    isSample: boolean("is_sample").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("idx_missions_status_date").on(t.status, t.startsAt)],
).enableRLS();

export const missionAssignments = pgTable(
  "mission_assignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    missionId: uuid("mission_id")
      .notNull()
      .references(() => missions.id, { onDelete: "cascade" }),
    volunteerId: uuid("volunteer_id")
      .notNull()
      .references(() => volunteers.id, { onDelete: "cascade" }),
    roleInMission: text("role_in_mission").default("Volunteer"),
    attendance: attendanceStatus("attendance").notNull().default("applied"),
    hoursAwarded: numeric("hours_awarded", { precision: 4, scale: 1, mode: "number" }).notNull().default(0),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    unique("mission_assignments_mission_volunteer_key").on(t.missionId, t.volunteerId),
    index("idx_assignments_volunteer").on(t.volunteerId),
  ],
).enableRLS();

export const callLogs = pgTable(
  "call_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    volunteerId: uuid("volunteer_id")
      .notNull()
      .references(() => volunteers.id, { onDelete: "cascade" }),
    missionId: uuid("mission_id").references(() => missions.id, { onDelete: "set null" }),
    adminId: uuid("admin_id").references(() => adminUsers.id, { onDelete: "set null" }),
    channel: contactChannel("channel").notNull().default("phone_call"),
    outcome: callOutcome("outcome").notNull(),
    note: text("note"),
    calledAt: timestamp("called_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_call_logs_volunteer").on(t.volunteerId, t.calledAt.desc())],
).enableRLS();

export const certificates = pgTable(
  "certificates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    verificationCode: text("verification_code")
      .notNull()
      .unique()
      .default(
        sql`('CERT-AJAS-' || to_char(now(), 'YYYY') || '-' || upper(substring(md5(random()::text) from 1 for 5)))`,
      ),
    volunteerId: uuid("volunteer_id")
      .notNull()
      .references(() => volunteers.id, { onDelete: "cascade" }),
    /** Set when the certificate was issued for one mission; prevents issuing it twice. */
    missionId: uuid("mission_id").references(() => missions.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    hoursCertified: numeric("hours_certified", { precision: 6, scale: 1, mode: "number" }).notNull(),
    issuedAt: date("issued_at", { mode: "string" }).notNull().default(sql`current_date`),
    issuedBy: uuid("issued_by").references(() => adminUsers.id, { onDelete: "set null" }),
  },
  (t) => [
    unique("certificates_volunteer_mission_key").on(t.volunteerId, t.missionId),
    index("idx_certificates_volunteer").on(t.volunteerId),
  ],
).enableRLS();

/** Sign-in sessions for the team and for volunteers. Only a hash of the cookie is stored. */
export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    adminId: uuid("admin_id").references(() => adminUsers.id, { onDelete: "cascade" }),
    volunteerId: uuid("volunteer_id").references(() => volunteers.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [check("sessions_one_owner_check", sql`num_nonnulls(${t.adminId}, ${t.volunteerId}) = 1`)],
).enableRLS();

/** Mission cover photos uploaded by the team. Resized in the browser before they get here. */
export const media = pgTable("media", {
  id: uuid("id").primaryKey().defaultRandom(),
  mimeType: text("mime_type").notNull(),
  data: bytea("data").notNull(),
  uploadedBy: uuid("uploaded_by").references(() => adminUsers.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}).enableRLS();

/** Fixed-window counters that slow down password guessing and spam. */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  hits: integer("hits").notNull().default(1),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
}).enableRLS();

/* -------------------------------------------------------------------------- */
/* Public view: aggregate numbers only, never personal data                   */
/* -------------------------------------------------------------------------- */

export const publicImpactStats = pgView("public_impact_stats", {
  activeVolunteers: bigint("active_volunteers", { mode: "number" }).notNull(),
  completedMissions: bigint("completed_missions", { mode: "number" }).notNull(),
  totalHoursVolunteered: numeric("total_hours_volunteered", { mode: "number" }).notNull(),
  certificatesIssued: bigint("certificates_issued", { mode: "number" }).notNull(),
}).as(sql`
  select
    (select count(*) from volunteers where status = 'active') as active_volunteers,
    (select count(*) from missions where status = 'completed') as completed_missions,
    (select coalesce(sum(total_hours), 0) from volunteers) as total_hours_volunteered,
    (select count(*) from certificates) as certificates_issued
`);

/* -------------------------------------------------------------------------- */
/* Row types                                                                  */
/* -------------------------------------------------------------------------- */

export type Volunteer = typeof volunteers.$inferSelect;
export type Mission = typeof missions.$inferSelect;
export type AdminUser = typeof adminUsers.$inferSelect;
export type Certificate = typeof certificates.$inferSelect;

export type VolunteerStatus = (typeof volunteerStatus.enumValues)[number];
export type MissionPillar = (typeof missionPillar.enumValues)[number];
export type MissionStatus = (typeof missionStatus.enumValues)[number];
export type AttendanceStatus = (typeof attendanceStatus.enumValues)[number];
export type ContactChannel = (typeof contactChannel.enumValues)[number];
export type CallOutcome = (typeof callOutcome.enumValues)[number];
export type AdminRole = (typeof adminRole.enumValues)[number];
