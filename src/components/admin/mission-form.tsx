"use client";

import { ImageUp } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { saveMission, uploadCover, type MissionInput } from "@/actions/missions";
import { useSiteText } from "@/components/locale-provider";
import { PILLARS } from "@/components/site/pillar-badge";
import { Button } from "@/components/ui/button";
import { Chip, describe, ErrorText, Field, FieldGroup, Input, Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { STOCK_COVERS } from "@/lib/options";
import { MISSION_STATUSES } from "./styles";
import { useAction } from "./use-action";
import { useAdminText } from "./use-admin-text";

const MAX_WIDTH = 1600;

/** Shrinks a phone photo in the browser: quick to send on mobile data, and light for visitors. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Empty image"))), "image/jpeg", 0.82),
  );
}

export function MissionForm({ id, defaults }: { id: string | null; defaults: MissionInput }) {
  const text = useAdminText();
  const t = text.missions.form;
  const pillars = useSiteText().pillars;
  const router = useRouter();
  const { pending, run } = useAction();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [cover, setCover] = useState(defaults.coverImageUrl);

  const field = (name: keyof MissionInput, hint?: string) => ({
    ...describe(name, { hint, error: errors[name] }),
    name,
    defaultValue: defaults[name],
  });

  return (
    <form
      noValidate
      className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start"
      onSubmit={(event) => {
        event.preventDefault();
        const input = {
          ...Object.fromEntries(new FormData(event.currentTarget)),
          coverImageUrl: cover,
        } as MissionInput;
        run(() => saveMission(id, input), {
          success: id ? text.missions.saved : text.missions.created,
          onSuccess: (saved) => {
            router.push(`/admin/missions/${saved.id}`);
          },
          onError: (error, fields) => {
            const names = Object.keys(fields);
            setErrors(fields);
            setFormError(error);
            if (names.length) requestAnimationFrame(() => document.getElementById(names[0])?.focus());
            return names.length > 0;
          },
        });
      }}
    >
      <fieldset className="min-w-0 space-y-5 rounded-xl border border-line bg-surface p-5 shadow-card">
        <legend className="float-start mb-5 w-full text-lg font-extrabold">{t.basics}</legend>
        <Field id="titleAr" label={t.titleAr} error={errors.titleAr} className="clear-both">
          <Input {...field("titleAr")} dir="rtl" lang="ar" maxLength={160} />
        </Field>
        <Field
          id="titleEn"
          label={t.titleEn}
          optional={text.common.optional}
          hint={t.englishHint}
          error={errors.titleEn}
        >
          <Input {...field("titleEn", t.englishHint)} dir="ltr" lang="en" maxLength={160} />
        </Field>
        <Field id="descriptionAr" label={t.descriptionAr} hint={t.descriptionHint} error={errors.descriptionAr}>
          <Textarea {...field("descriptionAr", t.descriptionHint)} dir="rtl" lang="ar" rows={5} maxLength={4000} />
        </Field>
        <Field
          id="descriptionEn"
          label={t.descriptionEn}
          optional={text.common.optional}
          error={errors.descriptionEn}
        >
          <Textarea {...field("descriptionEn")} dir="ltr" lang="en" rows={5} maxLength={4000} />
        </Field>
        <FieldGroup id="pillar" label={t.pillar}>
          <div className="flex flex-wrap gap-2">
            {PILLARS.map((pillar) => (
              <Chip
                key={pillar}
                type="radio"
                name="pillar"
                value={pillar}
                defaultChecked={defaults.pillar === pillar}
              >
                {pillars[pillar].name}
              </Chip>
            ))}
          </div>
        </FieldGroup>
        <Field id="location" label={t.location} hint={t.locationHint} error={errors.location}>
          <Input {...field("location", t.locationHint)} dir="auto" maxLength={200} />
        </Field>
      </fieldset>

      <div className="space-y-5">
        <fieldset className="min-w-0 rounded-xl border border-line bg-surface p-5 shadow-card">
          <legend className="float-start mb-5 w-full text-lg font-extrabold">{t.when}</legend>
          <div className="clear-both grid gap-5 sm:grid-cols-2">
            <Field id="startsAt" label={t.startsAt} error={errors.startsAt}>
              <Input {...field("startsAt")} type="datetime-local" />
            </Field>
            <Field id="endsAt" label={t.endsAt} optional={text.common.optional} error={errors.endsAt}>
              <Input {...field("endsAt")} type="datetime-local" />
            </Field>
            <Field id="spotsNeeded" label={t.spots} error={errors.spotsNeeded}>
              <Input {...field("spotsNeeded")} inputMode="numeric" className="tabular-nums" />
            </Field>
            <Field id="hoursValue" label={t.hours} error={errors.hoursValue}>
              <Input {...field("hoursValue")} inputMode="decimal" className="tabular-nums" />
            </Field>
            <Field id="status" label={t.status} className="sm:col-span-2">
              <Select {...field("status")}>
                {MISSION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {text.missions.statuses[status]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </fieldset>

        <CoverPicker value={cover} onChange={setCover} error={errors.coverImageUrl} />
      </div>

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] -mx-4 border-t border-line bg-surface px-4 py-3 sm:mx-0 sm:rounded-xl sm:border sm:px-5 lg:bottom-4 lg:col-span-2">
        <div aria-live="assertive">
          {formError && Object.keys(errors).length > 0 && <ErrorText>{formError}</ErrorText>}
        </div>
        <Button type="submit" size="lg" className="w-full sm:w-auto sm:px-10" pending={pending}>
          {t.submit}
        </Button>
      </div>
    </form>
  );
}

function CoverPicker({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (url: string) => void;
  error?: string;
}) {
  const t = useAdminText().missions.form;
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const { pending, run } = useAction();

  const upload = (file: File) =>
    run(
      async () => {
        const body = new FormData();
        try {
          body.set("photo", await shrink(file), "cover.jpg");
        } catch {
          return { ok: false as const, error: t.errors.image };
        }
        return uploadCover(body);
      },
      {
        onSuccess: ({ url }) => onChange(url),
        onError: (message) => {
          toast.error(message);
          return true;
        },
      },
    );

  return (
    <section aria-labelledby="cover-title" className="rounded-xl border border-line bg-surface p-5 shadow-card">
      <h2 id="cover-title" className="text-lg font-extrabold">
        {t.cover}
      </h2>
      {value && (
        <div className="relative mt-4 aspect-16/10 overflow-hidden rounded-lg bg-surface-muted">
          <Image src={value} alt="" fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) upload(file);
        }}
      />
      <Button variant="outline" className="mt-4 w-full" pending={pending} onClick={() => inputRef.current?.click()}>
        {!pending && <ImageUp aria-hidden className="size-5" />}
        {pending ? t.uploading : t.upload}
      </Button>
      {error && <ErrorText>{error}</ErrorText>}

      <p id="stock-label" className="mt-5 text-sm font-semibold text-ink-soft">
        {t.stock}
      </p>
      <div role="group" aria-labelledby="stock-label" className="mt-2 grid grid-cols-5 gap-2">
        {STOCK_COVERS.map((url, i) => (
          <button
            key={url}
            type="button"
            aria-pressed={value === url}
            aria-label={`${t.cover} ${i + 1}`}
            onClick={() => onChange(url)}
            className={cn(
              "relative aspect-square overflow-hidden rounded-lg",
              value === url ? "ring-3 ring-brand-green ring-offset-2" : "opacity-80 hover:opacity-100",
            )}
          >
            <Image src={url} alt="" fill sizes="110px" className="object-cover" />
          </button>
        ))}
      </div>
    </section>
  );
}
