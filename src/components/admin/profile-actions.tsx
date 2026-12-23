"use client";

import { Award, ClipboardPen, MessageCircle, MessageSquareText, Pencil, Phone as PhoneIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { issueCertificate } from "@/actions/certificates";
import {
  deleteVolunteer,
  saveNotes,
  setVolunteerStatus,
  updateVolunteer,
  type VolunteerEdit,
} from "@/actions/volunteers";
import { useLocale, useSiteText } from "@/components/locale-provider";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Chip, describe, Field, FieldGroup, Input, Select, Switch, Textarea } from "@/components/ui/form";
import type { VolunteerStatus } from "@/db/schema";
import { AVAILABILITY, BLOOD_GROUPS, GENDERS, SKILLS } from "@/lib/options";
import { formatPhone } from "@/lib/phone";
import { ConfirmButton } from "./confirm-button";
import { LogCallDialog, type CallTarget, type MissionOption } from "./log-call-dialog";
import { useAction } from "./use-action";
import { useAdminText } from "./use-admin-text";

/* ------------------------------- Contacting -------------------------------- */

export function ContactBar({
  volunteer,
  missions,
  messageUrl,
}: {
  volunteer: { id: string; name: string; phone: string; hasWhatsapp: boolean };
  missions: MissionOption[];
  messageUrl: string;
}) {
  const t = useAdminText().directory;
  const [target, setTarget] = useState<CallTarget | null>(null);
  const open = (channel: CallTarget["channel"]) => setTarget({ ...volunteer, channel });

  return (
    <>
      <div className="grid grid-cols-3 gap-2 sm:flex">
        <a
          href={`tel:${volunteer.phone}`}
          onClick={() => open("phone_call")}
          className={buttonClass("green", "tight", "sm:px-5")}
        >
          <PhoneIcon aria-hidden className="size-4.5" />
          {t.call}
        </a>
        <a
          href={messageUrl}
          target={volunteer.hasWhatsapp ? "_blank" : undefined}
          rel="noreferrer"
          onClick={() => open(volunteer.hasWhatsapp ? "whatsapp" : "sms")}
          className={buttonClass("green-soft", "tight", "sm:px-5")}
        >
          {volunteer.hasWhatsapp ? (
            <MessageCircle aria-hidden className="size-4.5" />
          ) : (
            <MessageSquareText aria-hidden className="size-4.5" />
          )}
          {volunteer.hasWhatsapp ? t.whatsapp : "SMS"}
        </a>
        <Button variant="outline" size="tight" className="sm:px-5" onClick={() => open("phone_call")}>
          <ClipboardPen aria-hidden className="size-4.5" />
          {t.log}
        </Button>
      </div>
      <LogCallDialog target={target} missions={missions} onClose={() => setTarget(null)} />
    </>
  );
}

/* -------------------------------- Membership ------------------------------- */

const STATUSES: VolunteerStatus[] = ["pending", "active", "inactive", "blacklisted"];

export function MembershipSelect({ id, status }: { id: string; status: VolunteerStatus }) {
  const text = useAdminText();
  const { pending, run } = useAction();
  return (
    <Field id="membership" label={text.profile.status}>
      <Select
        id="membership"
        value={status}
        disabled={pending}
        onChange={(event) =>
          run(() => setVolunteerStatus(id, event.target.value as VolunteerStatus), {
            success: text.profile.statusSaved,
          })
        }
      >
        {STATUSES.map((value) => (
          <option key={value} value={value}>
            {text.volunteerStatus[value]}
          </option>
        ))}
      </Select>
    </Field>
  );
}

export function NotesForm({ id, notes }: { id: string; notes: string }) {
  const t = useAdminText().profile;
  const { pending, run } = useAction();
  const [value, setValue] = useState(notes);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(() => saveNotes(id, value), { success: t.notesSaved });
      }}
    >
      <Field id="notes" label={t.notes} hint={t.notesHint}>
        <Textarea
          {...describe("notes", { hint: t.notesHint })}
          maxLength={5000}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </Field>
      <Button type="submit" variant="outline" className="mt-3" pending={pending} disabled={value.trim() === notes}>
        {t.notesSave}
      </Button>
    </form>
  );
}

/* ------------------------------- Certificates ------------------------------ */

export function IssueCertificate({ volunteerId, hours }: { volunteerId: string; hours: number }) {
  const text = useAdminText();
  const t = text.certificates;
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { pending, run } = useAction();

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Award aria-hidden className="size-4.5" />
        {t.issue}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t.issueTitle}
        description={t.issueBody}
        closeLabel={text.common.close}
      >
        <form
          noValidate
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            run(
              () =>
                issueCertificate(volunteerId, {
                  title: String(form.get("title")),
                  hours: String(form.get("hours")),
                }),
              {
                success: t.issued,
                onSuccess: () => {
                  setErrors({});
                  setOpen(false);
                },
                onError: (_, fields) => {
                  setErrors(fields);
                  return Object.keys(fields).length > 0;
                },
              },
            );
          }}
        >
          <Field id="certificate-title" label={t.forTitle} error={errors.title}>
            <Input
              {...describe("certificate-title", { error: errors.title })}
              name="title"
              maxLength={200}
              placeholder={t.forPlaceholder}
            />
          </Field>
          <Field id="certificate-hours" label={t.hours} error={errors.hours}>
            <Input
              {...describe("certificate-hours", { error: errors.hours })}
              name="hours"
              inputMode="decimal"
              defaultValue={hours > 0 ? hours : ""}
              className="max-w-32 tabular-nums"
            />
          </Field>
          <Button type="submit" size="lg" className="w-full" pending={pending}>
            {t.submit}
          </Button>
        </form>
      </Dialog>
    </>
  );
}

/* ---------------------------------- Editing -------------------------------- */

export type EditableVolunteer = {
  id: string;
  fullName: string;
  phone: string;
  hasWhatsapp: boolean;
  email: string;
  gender: string;
  birthDate: string;
  wilaya: string;
  commune: string;
  academicOrJob: string;
  bloodGroup: string;
  skills: string[];
  availability: string[];
};

export function EditVolunteer({ volunteer }: { volunteer: EditableVolunteer }) {
  const text = useAdminText();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Pencil aria-hidden className="size-4.5" />
        {text.profile.edit}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={text.profile.editTitle}
        closeLabel={text.common.close}
      >
        <EditForm volunteer={volunteer} onSaved={() => setOpen(false)} />
      </Dialog>
    </>
  );
}

function EditForm({ volunteer, onSaved }: { volunteer: EditableVolunteer; onSaved: () => void }) {
  const locale = useLocale();
  const site = useSiteText();
  const labels = site.join;
  const text = useAdminText();
  const { pending, run } = useAction();
  const [wilaya, setWilaya] = useState(volunteer.wilaya);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [geo, setGeo] = useState<typeof import("@/lib/geo")>();

  useEffect(() => {
    let active = true;
    import("@/lib/geo").then((module) => active && setGeo(module));
    return () => {
      active = false;
    };
  }, []);

  const message = (field: string) => {
    const key = errors[field];
    if (!key) return undefined;
    if (key === "taken") return text.profile.phoneTaken;
    if (key === "email") return text.profile.invalidEmail;
    return labels.errors[key as keyof typeof labels.errors] ?? text.profile.invalid;
  };

  const submit = (form: FormData) => {
    const value = (key: string) => String(form.get(key) ?? "");
    const input = {
      fullName: value("fullName"),
      phone: value("phone"),
      hasWhatsapp: form.has("hasWhatsapp"),
      email: value("email").trim(),
      gender: value("gender"),
      birthDate: value("birthDate"),
      wilaya,
      commune: value("commune"),
      academicOrJob: value("academicOrJob"),
      bloodGroup: value("bloodGroup"),
      skills: form.getAll("skills"),
      availability: form.getAll("availability"),
    } as VolunteerEdit;
    run(() => updateVolunteer(volunteer.id, input), {
      success: text.profile.saved,
      onSuccess: onSaved,
      onError: (_, fields) => {
        setErrors(fields);
        const first = Object.keys(fields)[0];
        if (first) requestAnimationFrame(() => document.getElementById(`edit-${first}`)?.focus());
        return Boolean(first);
      },
    });
  };

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget));
      }}
    >
      <Field id="edit-fullName" label={labels.fullName} error={message("fullName")}>
        <Input
          {...describe("edit-fullName", { error: errors.fullName })}
          name="fullName"
          maxLength={80}
          defaultValue={volunteer.fullName}
        />
      </Field>
      <div>
        <Field id="edit-phone" label={labels.phone} error={message("phone")}>
          <Input
            {...describe("edit-phone", { error: errors.phone })}
            name="phone"
            type="tel"
            dir="ltr"
            className="tabular-nums rtl:text-end"
            defaultValue={formatPhone(volunteer.phone)}
          />
        </Field>
        <Switch name="hasWhatsapp" className="mt-2" defaultChecked={volunteer.hasWhatsapp}>
          {text.profile.hasWhatsapp}
        </Switch>
      </div>
      <Field id="edit-email" label={text.profile.email} optional={text.common.optional} error={message("email")}>
        <Input
          {...describe("edit-email", { error: errors.email })}
          name="email"
          type="email"
          dir="ltr"
          className="rtl:text-end"
          defaultValue={volunteer.email}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="edit-gender" label={labels.gender}>
          <Select id="edit-gender" name="gender" defaultValue={volunteer.gender}>
            <option value="">{text.common.unknown}</option>
            {GENDERS.map((value) => (
              <option key={value} value={value}>
                {site.options.gender[value]}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="edit-birthDate" label={labels.birthDate} error={message("birthDate")}>
          <Input
            {...describe("edit-birthDate", { error: errors.birthDate })}
            name="birthDate"
            type="date"
            defaultValue={volunteer.birthDate}
          />
        </Field>
        <Field id="edit-wilaya" label={labels.wilaya}>
          <Select id="edit-wilaya" value={wilaya} onChange={(event) => setWilaya(event.target.value)}>
            {(geo?.wilayaOptions(locale) ?? [{ value: wilaya, label: "…" }]).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="edit-commune" label={labels.commune} error={message("commune")}>
          <Select
            // Remount when the list changes so the saved commune is selected once it has loaded.
            key={`${wilaya}-${Boolean(geo)}`}
            {...describe("edit-commune", { error: errors.commune })}
            name="commune"
            defaultValue={wilaya === volunteer.wilaya ? volunteer.commune : ""}
          >
            <option value="">{labels.communePlaceholder}</option>
            {(geo?.communeOptions(wilaya, locale) ?? [{ value: volunteer.commune, label: "…" }]).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field id="edit-academicOrJob" label={labels.job} optional={labels.optional} error={message("academicOrJob")}>
        <Input
          {...describe("edit-academicOrJob", { error: errors.academicOrJob })}
          name="academicOrJob"
          maxLength={80}
          defaultValue={volunteer.academicOrJob}
        />
      </Field>
      <Field id="edit-bloodGroup" label={labels.blood} optional={labels.optional}>
        <Select id="edit-bloodGroup" name="bloodGroup" defaultValue={volunteer.bloodGroup}>
          <option value="">{text.common.unknown}</option>
          {BLOOD_GROUPS.map((group) => (
            <option key={group} value={group}>
              {group === "Unknown" ? site.options.blood.Unknown : `\u200e${group}\u200e`}
            </option>
          ))}
        </Select>
      </Field>
      <FieldGroup id="edit-skills" label={text.profile.skills}>
        <div className="flex flex-wrap gap-2">
          {SKILLS.map((skill) => (
            <Chip
              key={skill}
              type="checkbox"
              name="skills"
              value={skill}
              defaultChecked={volunteer.skills.includes(skill)}
            >
              {site.options.skills[skill]}
            </Chip>
          ))}
        </div>
      </FieldGroup>
      <FieldGroup id="edit-availability" label={text.profile.availability}>
        <div className="flex flex-wrap gap-2">
          {AVAILABILITY.map((slot) => (
            <Chip
              key={slot}
              type="checkbox"
              name="availability"
              value={slot}
              defaultChecked={volunteer.availability.includes(slot)}
            >
              {site.options.availability[slot]}
            </Chip>
          ))}
        </div>
      </FieldGroup>
      <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-line bg-surface px-5 pt-3 pb-5">
        <Button type="submit" size="lg" className="w-full" pending={pending}>
          {text.common.save}
        </Button>
      </div>
    </form>
  );
}

export function DeleteVolunteer({ id, name }: { id: string; name: string }) {
  const t = useAdminText().profile;
  const router = useRouter();
  return (
    <ConfirmButton
      variant="danger-ghost"
      label={t.delete}
      question={t.deleteConfirm(name)}
      action={() => deleteVolunteer(id)}
      success={t.deleted}
      onSuccess={() => router.replace("/admin")}
    >
      {t.delete}
    </ConfirmButton>
  );
}
