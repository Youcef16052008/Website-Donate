CREATE TYPE "public"."admin_role" AS ENUM('president', 'coordinator', 'media');--> statement-breakpoint
CREATE TYPE "public"."attendance_status" AS ENUM('applied', 'confirmed', 'attended', 'no_show');--> statement-breakpoint
CREATE TYPE "public"."call_outcome" AS ENUM('confirmed', 'no_answer', 'busy_call_later', 'declined', 'wrong_number');--> statement-breakpoint
CREATE TYPE "public"."contact_channel" AS ENUM('phone_call', 'whatsapp', 'sms');--> statement-breakpoint
CREATE TYPE "public"."mission_pillar" AS ENUM('volunteering', 'citizenship', 'civil_society');--> statement-breakpoint
CREATE TYPE "public"."mission_status" AS ENUM('draft', 'open', 'full', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."volunteer_status" AS ENUM('pending', 'active', 'inactive', 'blacklisted');--> statement-breakpoint
CREATE TABLE "admin_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"role" "admin_role" DEFAULT 'coordinator' NOT NULL,
	"password_hash" text,
	"is_sample" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "admin_users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "call_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"volunteer_id" uuid NOT NULL,
	"mission_id" uuid,
	"admin_id" uuid,
	"channel" "contact_channel" DEFAULT 'phone_call' NOT NULL,
	"outcome" "call_outcome" NOT NULL,
	"note" text,
	"called_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "call_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "certificates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"verification_code" text DEFAULT ('CERT-AJAS-' || to_char(now(), 'YYYY') || '-' || upper(substring(md5(random()::text) from 1 for 5))) NOT NULL,
	"volunteer_id" uuid NOT NULL,
	"mission_id" uuid,
	"title" text NOT NULL,
	"hours_certified" numeric(6, 1) NOT NULL,
	"issued_at" date DEFAULT current_date NOT NULL,
	"issued_by" uuid,
	CONSTRAINT "certificates_verification_code_unique" UNIQUE("verification_code"),
	CONSTRAINT "certificates_volunteer_mission_key" UNIQUE("volunteer_id","mission_id")
);
--> statement-breakpoint
ALTER TABLE "certificates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mime_type" text NOT NULL,
	"data" "bytea" NOT NULL,
	"uploaded_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "media" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "mission_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mission_id" uuid NOT NULL,
	"volunteer_id" uuid NOT NULL,
	"role_in_mission" text DEFAULT 'Volunteer',
	"attendance" "attendance_status" DEFAULT 'applied' NOT NULL,
	"hours_awarded" numeric(4, 1) DEFAULT 0 NOT NULL,
	"checked_in_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mission_assignments_mission_volunteer_key" UNIQUE("mission_id","volunteer_id")
);
--> statement-breakpoint
ALTER TABLE "mission_assignments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "missions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title_ar" text NOT NULL,
	"title_en" text NOT NULL,
	"description_ar" text NOT NULL,
	"description_en" text NOT NULL,
	"pillar" "mission_pillar" DEFAULT 'volunteering' NOT NULL,
	"location" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"spots_needed" integer DEFAULT 20 NOT NULL,
	"hours_value" numeric(4, 1) DEFAULT 4 NOT NULL,
	"status" "mission_status" DEFAULT 'open' NOT NULL,
	"cover_image_url" text,
	"created_by" uuid,
	"is_sample" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "missions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"hits" integer DEFAULT 1 NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rate_limits" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"admin_id" uuid,
	"volunteer_id" uuid,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_one_owner_check" CHECK (num_nonnulls("sessions"."admin_id", "sessions"."volunteer_id") = 1)
);
--> statement-breakpoint
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "volunteers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_code" text DEFAULT ('AJAS-' || upper(substring(md5(random()::text) from 1 for 6))) NOT NULL,
	"full_name" text NOT NULL,
	"phone" text NOT NULL,
	"has_whatsapp" boolean DEFAULT true NOT NULL,
	"email" text,
	"birth_date" date,
	"gender" text,
	"wilaya" text DEFAULT 'Oran' NOT NULL,
	"commune" text NOT NULL,
	"academic_or_job" text,
	"skills" text[] DEFAULT '{}'::text[] NOT NULL,
	"availability" text[] DEFAULT '{}'::text[] NOT NULL,
	"blood_group" text,
	"status" "volunteer_status" DEFAULT 'pending' NOT NULL,
	"total_hours" numeric(6, 1) DEFAULT 0 NOT NULL,
	"internal_notes" text,
	"is_sample" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "volunteers_member_code_unique" UNIQUE("member_code"),
	CONSTRAINT "volunteers_phone_unique" UNIQUE("phone"),
	CONSTRAINT "volunteers_gender_check" CHECK ("volunteers"."gender" in ('male', 'female')),
	CONSTRAINT "volunteers_blood_group_check" CHECK ("volunteers"."blood_group" in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'))
);
--> statement-breakpoint
ALTER TABLE "volunteers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "call_logs" ADD CONSTRAINT "call_logs_volunteer_id_volunteers_id_fk" FOREIGN KEY ("volunteer_id") REFERENCES "public"."volunteers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "call_logs" ADD CONSTRAINT "call_logs_mission_id_missions_id_fk" FOREIGN KEY ("mission_id") REFERENCES "public"."missions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "call_logs" ADD CONSTRAINT "call_logs_admin_id_admin_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_volunteer_id_volunteers_id_fk" FOREIGN KEY ("volunteer_id") REFERENCES "public"."volunteers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_mission_id_missions_id_fk" FOREIGN KEY ("mission_id") REFERENCES "public"."missions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_issued_by_admin_users_id_fk" FOREIGN KEY ("issued_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_uploaded_by_admin_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mission_assignments" ADD CONSTRAINT "mission_assignments_mission_id_missions_id_fk" FOREIGN KEY ("mission_id") REFERENCES "public"."missions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mission_assignments" ADD CONSTRAINT "mission_assignments_volunteer_id_volunteers_id_fk" FOREIGN KEY ("volunteer_id") REFERENCES "public"."volunteers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "missions" ADD CONSTRAINT "missions_created_by_admin_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_admin_id_admin_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_volunteer_id_volunteers_id_fk" FOREIGN KEY ("volunteer_id") REFERENCES "public"."volunteers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_call_logs_volunteer" ON "call_logs" USING btree ("volunteer_id","called_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "idx_certificates_volunteer" ON "certificates" USING btree ("volunteer_id");--> statement-breakpoint
CREATE INDEX "idx_assignments_volunteer" ON "mission_assignments" USING btree ("volunteer_id");--> statement-breakpoint
CREATE INDEX "idx_missions_status_date" ON "missions" USING btree ("status","starts_at");--> statement-breakpoint
CREATE INDEX "idx_volunteers_status" ON "volunteers" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_volunteers_commune" ON "volunteers" USING btree ("commune");--> statement-breakpoint
CREATE INDEX "idx_volunteers_skills" ON "volunteers" USING gin ("skills");--> statement-breakpoint
CREATE INDEX "idx_volunteers_availability" ON "volunteers" USING gin ("availability");--> statement-breakpoint
CREATE VIEW "public"."public_impact_stats" AS (
  select
    (select count(*) from volunteers where status = 'active') as active_volunteers,
    (select count(*) from missions where status = 'completed') as completed_missions,
    (select coalesce(sum(total_hours), 0) from volunteers) as total_hours_volunteered,
    (select count(*) from certificates) as certificates_issued
);