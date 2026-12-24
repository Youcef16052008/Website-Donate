"use client";

import { ArrowRight, Check, CircleCheck, Copy } from "lucide-react";
import { useEffect, useRef, useState, useTransition, type SubmitEvent } from "react";
import { registerVolunteer } from "@/actions/member";
import { isPhoneRegistered } from "@/actions/check-phone";
import { KhatimPattern } from "@/components/brand";
import { useLocale, useSiteText } from "@/components/locale-provider";
import { MemberCard } from "@/components/member/member-card";
import { AmbientMesh } from "@/components/ui/ambient";
import { Button, ButtonLink } from "@/components/ui/button";
import { Chip, describe, ErrorText, Field, FieldGroup, Input, Select, Switch } from "@/components/ui/form";
import { Ltr, Phone } from "@/components/ui/text";
import { cn } from "@/lib/cn";
import {
  aboutSchema,
  fieldErrors,
  placeSchema,
  skillsSchema,
  type FieldErrors,
  type JoinField,
  type JoinInput,
} from "@/lib/join-schema";
import { AVAILABILITY, BLOOD_GROUPS, GENDERS, SKILLS } from "@/lib/options";
import { normalizePhone, toWesternDigits } from "@/lib/phone";

type Geo = typeof import("@/lib/geo");

const emptyForm = {
  fullName: "",
  phone: "",
  hasWhatsapp: true,
  gender: "",
  day: "",
  month: "",
  year: "",
  wilaya: "Oran",
  commune: "",
  academicOrJob: "",
  bloodGroup: "",
  skills: [] as string[],
  availability: [] as string[],
};
type Form = typeof emptyForm;

const steps = [
  { schema: aboutSchema, fields: ["fullName", "phone", "gender", "birthDate"] },
  { schema: placeSchema, fields: ["wilaya", "commune", "academicOrJob", "bloodGroup"] },
  { schema: skillsSchema, fields: ["skills", "availability"] },
] as const;

/** Where to put the cursor when a field needs attention. */
const focusTarget: Partial<Record<JoinField, string>> = {
  gender: "gender-male",
  birthDate: "birth-day",
  skills: `skill-${SKILLS[0]}`,
  availability: `availability-${AVAILABILITY[0]}`,
};

function toInput(form: Form): JoinInput {
  const { day, month, year, ...rest } = form;
  return {
    ...rest,
    birthDate: `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`,
  } as JoinInput;
}

type Outcome = { memberCode: string; addedToMission: boolean };

export function JoinWizard({
  mission,
  isMember,
}: {
  mission: { id: string; title: string; when: string } | null;
  isMember: boolean;
}) {
  const locale = useLocale();
  const text = useSiteText();
  const t = text.join;

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<FieldErrors<JoinField>>({});
  const [formError, setFormError] = useState<string>();
  const [duplicate, setDuplicate] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();
  const [geo, setGeo] = useState<Geo>();
  const [pending, startTransition] = useTransition();

  const topRef = useRef<HTMLHeadingElement>(null);
  const trapRef = useRef<HTMLInputElement>(null);
  const moved = useRef(false);

  // The commune list is large, so it loads while the first step is being filled in.
  useEffect(() => {
    let active = true;
    import("@/lib/geo").then((module) => active && setGeo(module));
    return () => {
      active = false;
    };
  }, []);

  // After changing step, start reading from its heading.
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo({ top: 0 });
    topRef.current?.focus({ preventScroll: true });
  }, [step, outcome]);

  const set = <Key extends keyof Form>(key: Key, value: Form[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));
    const field = (key === "day" || key === "month" || key === "year" ? "birthDate" : key) as JoinField;
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
    setFormError(undefined);
  };

  const toggle = (key: "skills" | "availability", value: string) =>
    set(key, form[key].includes(value) ? form[key].filter((item) => item !== value) : [...form[key], value]);

  const goTo = (next: number) => {
    moved.current = true;
    setStep(next);
  };

  const showErrors = (found: FieldErrors<JoinField>) => {
    setErrors(found);
    const first = (Object.keys(found) as JoinField[])[0];
    const target = steps.findIndex(({ fields }) => (fields as readonly string[]).includes(first));
    if (target >= 0 && target !== step) goTo(target);
    // Wait for the message to be on the page so screen readers announce it with the field.
    requestAnimationFrame(() => document.getElementById(focusTarget[first] ?? first)?.focus());
  };

  const message = (field: JoinField) => {
    const key = errors[field];
    return key ? (t.errors[key as keyof typeof t.errors] ?? t.errors.form) : undefined;
  };

  const checkPhone = (value: string) => {
    if (!normalizePhone(value)) return;
    startTransition(async () => {
      try {
        setDuplicate(await isPhoneRegistered(value));
      } catch {
        // Offline: the final check happens when the form is sent.
      }
    });
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const input = toInput(form);
    const result = steps[step].schema.safeParse(input);
    if (!result.success) return showErrors(fieldErrors<JoinField>(result.error));
    if (step === 0 && duplicate) return document.getElementById("phone")?.focus();
    if (step < steps.length - 1) return goTo(step + 1);

    startTransition(async () => {
      try {
        const response = await registerVolunteer(input, mission?.id ?? null, trapRef.current?.value ?? "");
        if (response.status === "ok") {
          moved.current = true;
          setOutcome(response);
        } else if (response.status === "duplicate") {
          setDuplicate(true);
          goTo(0);
        } else if (response.status === "invalid") {
          showErrors(response.errors);
        } else {
          setFormError(response.message);
        }
      } catch {
        setFormError(t.errors.network);
      }
    });
  };

  if (outcome) {
    return (
      <Success headingRef={topRef} name={form.fullName.trim()} outcome={outcome} />
    );
  }

  const headings = [t.aboutTitle, t.placeTitle, t.skillsTitle];
  const normalizedPhone = normalizePhone(form.phone);

  // The preview card on the right fills in as the volunteer types.
  const previewName = form.fullName.trim() || text.how.sampleName;
  const previewPlace = geo
    ? form.commune
      ? geo.placeLabel(form.wilaya, form.commune, locale)
      : geo.wilayaLabel(form.wilaya, locale)
    : undefined;
  const previewSubtitle = [previewPlace, form.academicOrJob.trim()].filter(Boolean).join(" · ") || undefined;
  const skillLabels = text.options.skills as Record<string, string>;
  const previewSkills = form.skills.map((skill) => skillLabels[skill]).filter(Boolean);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-10">
      <form
        onSubmit={submit}
        noValidate
        className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-8"
      >
        <p className="font-bold text-ink-soft">
          {t.step(step + 1, steps.length)}
          <span aria-hidden>{locale === "ar" ? "، " : ", "}</span>
          {t.stepNames[step]}
        </p>
        <div aria-hidden className="mt-3 grid grid-cols-3 gap-1.5">
          {steps.map((_, i) => (
            <span
              key={i}
              className={cn("h-1.5 rounded-full transition-colors", i <= step ? "bg-brand-green" : "bg-line")}
            />
          ))}
        </div>

        {isMember && (
          <p className="mt-6 rounded-xl bg-surface-muted p-4 font-semibold">
            {t.alreadyMember}{" "}
            <ButtonLink href="/member" variant="ghost" className="underline underline-offset-4">
              {t.openCard}
            </ButtonLink>
          </p>
        )}

        {mission && step === 0 && (
          <div className="mt-6 rounded-xl border border-line bg-surface-muted p-4">
            <p className="text-sm text-ink-soft">{t.forMission}</p>
            <p className="font-extrabold">{mission.title}</p>
            <p className="text-sm text-ink-soft">{mission.when}</p>
          </div>
        )}

        <h1 ref={topRef} tabIndex={-1} className="mt-7 text-3xl font-extrabold outline-none">
          {headings[step]}
        </h1>

        <div key={step} className="step-in mt-6 space-y-6">
          {step === 0 && (
            <>
              <Field id="fullName" label={t.fullName} hint={t.fullNameHint} error={message("fullName")}>
                <Input
                  {...describe("fullName", { hint: t.fullNameHint, error: errors.fullName })}
                  name="name"
                  autoComplete="name"
                  value={form.fullName}
                  maxLength={80}
                  onChange={(event) => set("fullName", event.target.value)}
                />
              </Field>

              <div>
                <Field id="phone" label={t.phone} hint={t.phoneHint} error={message("phone")}>
                  <span className="relative block">
                    <Input
                      {...describe("phone", { hint: t.phoneHint, error: errors.phone })}
                      name="tel"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      dir="ltr"
                      placeholder="0550 12 34 56"
                      className="tabular-nums rtl:text-end"
                      value={form.phone}
                      maxLength={24}
                      onChange={(event) => {
                        setDuplicate(false);
                        set("phone", event.target.value);
                      }}
                      onBlur={(event) => checkPhone(event.target.value)}
                    />
                    {normalizedPhone && !duplicate && (
                      <Check
                        aria-hidden
                        className="absolute inset-y-0 end-3.5 my-auto size-5 text-brand-green"
                        strokeWidth={3}
                      />
                    )}
                  </span>
                </Field>

                <div aria-live="polite">
                  {duplicate && (
                    <div className="mt-3 rounded-xl border border-[#f3c6ce] bg-brand-red-soft p-4">
                      <p className="font-extrabold">{t.duplicateTitle}</p>
                      {normalizedPhone && (
                        <p className="font-bold">
                          <Phone value={normalizedPhone} />
                        </p>
                      )}
                      <p className="mt-1 text-ink-soft">{t.duplicateBody}</p>
                      <ButtonLink href="/member" variant="ink" className="mt-3">
                        {t.duplicateAction}
                      </ButtonLink>
                    </div>
                  )}
                </div>

                <Switch
                  className="mt-3"
                  checked={form.hasWhatsapp}
                  onChange={(event) => set("hasWhatsapp", event.target.checked)}
                >
                  {t.whatsapp}
                </Switch>
              </div>

              <FieldGroup id="gender" label={t.gender} error={message("gender")}>
                <div className="grid grid-cols-2 gap-2">
                  {GENDERS.map((gender) => (
                    <Chip
                      key={gender}
                      id={`gender-${gender}`}
                      type="radio"
                      name="gender"
                      shape="box"
                      className="justify-center"
                      checked={form.gender === gender}
                      onChange={() => set("gender", gender)}
                    >
                      {text.options.gender[gender]}
                    </Chip>
                  ))}
                </div>
              </FieldGroup>

              <BirthDate
                form={form}
                onChange={set}
                error={message("birthDate")}
                labels={{ legend: t.birthDate, day: t.day, month: t.month, year: t.year }}
              />
            </>
          )}

          {step === 1 && (
            <>
              <Field id="wilaya" label={t.wilaya} error={message("wilaya")}>
                <Select
                  {...describe("wilaya", { error: errors.wilaya })}
                  name="wilaya"
                  value={form.wilaya}
                  onChange={(event) => {
                    set("wilaya", event.target.value);
                    set("commune", "");
                  }}
                >
                  {(geo?.wilayaOptions(locale) ?? [{ value: form.wilaya, label: "…" }]).map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field id="commune" label={t.commune} error={message("commune")}>
                <Select
                  {...describe("commune", { error: errors.commune })}
                  name="commune"
                  value={form.commune}
                  onChange={(event) => set("commune", event.target.value)}
                >
                  <option value="" disabled>
                    {t.communePlaceholder}
                  </option>
                  {geo?.communeOptions(form.wilaya, locale).map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field id="academicOrJob" label={t.job} optional={t.optional} error={message("academicOrJob")}>
                <Input
                  {...describe("academicOrJob", { error: errors.academicOrJob })}
                  name="job"
                  autoComplete="organization-title"
                  placeholder={t.jobPlaceholder}
                  maxLength={80}
                  value={form.academicOrJob}
                  onChange={(event) => set("academicOrJob", event.target.value)}
                />
              </Field>

              <Field id="bloodGroup" label={t.blood} optional={t.optional} hint={t.bloodHint}>
                <Select
                  {...describe("bloodGroup", { hint: t.bloodHint })}
                  name="blood"
                  value={form.bloodGroup}
                  onChange={(event) => set("bloodGroup", event.target.value)}
                >
                  <option value="">{t.bloodPlaceholder}</option>
                  {BLOOD_GROUPS.map((group) => (
                    <option key={group} value={group}>
                      {group === "Unknown" ? text.options.blood.Unknown : `\u200e${group}\u200e`}
                    </option>
                  ))}
                </Select>
              </Field>
            </>
          )}

          {step === 2 && (
            <>
              <FieldGroup id="skills" label={t.skills} optional={t.optional} hint={t.skillsHint}>
                <div className="flex flex-wrap gap-2">
                  {SKILLS.map((skill) => (
                    <Chip
                      key={skill}
                      id={`skill-${skill}`}
                      type="checkbox"
                      checked={form.skills.includes(skill)}
                      onChange={() => toggle("skills", skill)}
                    >
                      {text.options.skills[skill]}
                    </Chip>
                  ))}
                </div>
              </FieldGroup>

              <FieldGroup
                id="availability"
                label={t.availability}
                hint={t.availabilityHint}
                error={message("availability")}
              >
                <div className="flex flex-wrap gap-2">
                  {AVAILABILITY.map((slot) => (
                    <Chip
                      key={slot}
                      id={`availability-${slot}`}
                      type="checkbox"
                      checked={form.availability.includes(slot)}
                      onChange={() => toggle("availability", slot)}
                    >
                      {text.options.availability[slot]}
                    </Chip>
                  ))}
                </div>
              </FieldGroup>

              <p className="text-sm text-ink-soft">{t.privacy}</p>
            </>
          )}
        </div>

        {/* Invisible to people; only bots fill it in. */}
        <div aria-hidden className="absolute -z-10 h-0 w-0 overflow-hidden">
          <label>
            Website
            <input ref={trapRef} type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <div className="mt-8 border-t border-line pt-5">
          <div aria-live="assertive">{formError && <ErrorText>{formError}</ErrorText>}</div>
          <div className="flex gap-2">
            {step > 0 && (
              <Button variant="outline" size="lg" onClick={() => goTo(step - 1)} disabled={pending}>
                <ArrowRight aria-hidden className="size-5 ltr:rotate-180" />
                {t.back}
              </Button>
            )}
            <Button type="submit" size="lg" className="grow" pending={pending && step === 2}>
              {step < 2 ? t.next : pending ? t.submitting : t.submit}
            </Button>
          </div>
        </div>
      </form>

      {/* Live preview: the Obsidian pass fills in with the name, commune and skills being typed. */}
      <aside
        id="live-preview"
        aria-label={t.stepNames[2]}
        className="obsidian-surface relative isolate hidden overflow-hidden rounded-3xl p-6 lg:sticky lg:top-24 lg:block lg:p-8"
      >
        <AmbientMesh className="-z-10" />
        <KhatimPattern id="join-khatim" className="-z-10 text-white/5" />
        <div className="relative grid gap-8">
          <div>
            <p className="text-sm font-bold tracking-wide text-brand-red uppercase">{text.member.passEyebrow}</p>
            <p className="mt-2 text-2xl/9 font-extrabold text-white">{text.member.passTitle}</p>
            <p className="mt-3 text-white/75">{text.member.passBody}</p>
          </div>

          <div className="mx-auto w-full max-w-88">
            <MemberCard
              id="join-preview"
              name={previewName}
              subtitle={previewSubtitle}
              skills={previewSkills}
              code="AJAS-••••••"
              status="pending"
              hours={0}
              missions={0}
              since={new Date().getFullYear()}
              locale={locale}
              t={text}
            />
          </div>
        </div>
      </aside>
    </div>
  );
}

/** Three short number boxes: faster on a phone than scrolling a calendar back twenty years. */
function BirthDate({
  form,
  onChange,
  error,
  labels,
}: {
  form: Form;
  onChange: (key: "day" | "month" | "year", value: string) => void;
  error?: string;
  labels: { legend: string; day: string; month: string; year: string };
}) {
  const parts = [
    { key: "day", id: "birth-day", label: labels.day, length: 2, placeholder: "14", autoComplete: "bday-day" },
    { key: "month", id: "birth-month", label: labels.month, length: 2, placeholder: "3", autoComplete: "bday-month" },
    { key: "year", id: "birth-year", label: labels.year, length: 4, placeholder: "2004", autoComplete: "bday-year" },
  ] as const;

  return (
    <FieldGroup id="birthDate" label={labels.legend} error={error}>
      <div className="grid max-w-sm grid-cols-[1fr_1fr_1.5fr] gap-2">
        {parts.map((part, i) => (
          <div key={part.key}>
            <label htmlFor={part.id} className="mb-1 block text-sm text-ink-soft">
              {part.label}
            </label>
            <Input
              id={part.id}
              inputMode="numeric"
              autoComplete={part.autoComplete}
              maxLength={part.length}
              placeholder={part.placeholder}
              className="text-center tabular-nums"
              value={form[part.key]}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "birthDate-error" : undefined}
              onChange={(event) => {
                const value = toWesternDigits(event.target.value).replace(/\D/g, "");
                onChange(part.key, value);
                const next = parts[i + 1];
                if (next && value.length === part.length) document.getElementById(next.id)?.focus();
              }}
            />
          </div>
        ))}
      </div>
    </FieldGroup>
  );
}

function Success({
  headingRef,
  name,
  outcome,
}: {
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  name: string;
  outcome: Outcome;
}) {
  const t = useSiteText().join;
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(outcome.memberCode);
      setCopied(true);
    } catch {
      // Clipboard blocked: the code stays on screen to write down.
    }
  };

  return (
    <div className="step-in mx-auto w-full max-w-xl px-4 py-12 sm:px-6 sm:py-16">
      <CircleCheck aria-hidden className="size-14 text-brand-green" strokeWidth={1.75} />
      <h1 ref={headingRef} tabIndex={-1} className="mt-4 text-3xl font-extrabold outline-none sm:text-4xl">
        {t.successTitle(name)}
      </h1>
      <p className="mt-2 text-lg text-ink-soft">
        {t.successBody} {outcome.addedToMission && t.successMission}
      </p>

      <div className="mt-8 rounded-xl border border-line bg-surface-muted p-5">
        <p className="font-bold text-ink-soft">{t.codeLabel}</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <p className="text-3xl/12 font-extrabold sm:text-4xl/14">
            <Ltr>{outcome.memberCode}</Ltr>
          </p>
          <Button variant="outline" onClick={copy}>
            {copied ? (
              <Check aria-hidden className="size-5 text-brand-green" strokeWidth={3} />
            ) : (
              <Copy aria-hidden className="size-5" />
            )}
            <span aria-live="polite">{copied ? t.copied : t.copy}</span>
          </Button>
        </div>
        <p className="mt-3 text-ink-soft">{t.codeHint}</p>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <ButtonLink href="/member" size="lg" className="grow">
          {t.openCard}
        </ButtonLink>
        <ButtonLink href="/" variant="outline" size="lg" className="grow">
          {t.home}
        </ButtonLink>
      </div>
    </div>
  );
}
