import { z } from "zod";
import { ageFrom } from "./dates";
import { AVAILABILITY, BLOOD_GROUPS, GENDERS, SKILLS } from "./options";
import { normalizePhone } from "./phone";

/**
 * Rules for the volunteer form, shared by the browser (instant feedback) and
 * the server (the check that counts). Messages are keys into join.errors.
 */
const fullName = z
  .string()
  .transform((value) => value.trim().replace(/\s+/g, " "))
  .refine((value) => value.length <= 80 && /^\S{2,}(\s+\S+)+$/.test(value), "fullName");

const phone = z.string().transform((value, context) => {
  const normalized = normalizePhone(value);
  if (!normalized) {
    context.addIssue({ code: "custom", message: "phone" });
    return z.NEVER;
  }
  return normalized;
});

const birthDate = z.string().superRefine((value, context) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = match && new Date(`${value}T00:00:00Z`);
  if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    context.addIssue({ code: "custom", message: "birthDate" });
    return;
  }
  const age = ageFrom(value);
  if (age < 6 || age > 100) context.addIssue({ code: "custom", message: "birthDateRange" });
});

export const aboutSchema = z.object({
  fullName,
  phone,
  hasWhatsapp: z.boolean(),
  gender: z.enum(GENDERS, { error: "gender" }),
  birthDate,
});

export const placeSchema = z.object({
  wilaya: z.string().min(1, "wilaya").max(60, "wilaya"),
  commune: z.string().min(1, "commune").max(80, "commune"),
  academicOrJob: z.string().trim().max(80, "job"),
  bloodGroup: z.enum(BLOOD_GROUPS).or(z.literal("")),
});

export const skillsSchema = z.object({
  skills: z.array(z.enum(SKILLS)).max(SKILLS.length),
  availability: z.array(z.enum(AVAILABILITY)).min(1, "availability").max(AVAILABILITY.length),
});

export const joinSchema = z.object({
  ...aboutSchema.shape,
  ...placeSchema.shape,
  ...skillsSchema.shape,
});

export type JoinInput = z.input<typeof joinSchema>;
export type JoinField = keyof JoinInput;
export type FieldErrors<Key extends string = string> = Partial<Record<Key, string>>;

/** First message per field, as { field: messageKey }. */
export function fieldErrors<Key extends string>(error: z.ZodError): FieldErrors<Key> {
  const errors: FieldErrors<Key> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as Key | undefined;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}
