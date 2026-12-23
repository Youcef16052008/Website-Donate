"use client";

import { KeyRound, UserPlus } from "lucide-react";
import { useRef, useState, type SubmitEvent } from "react";
import {
  addTeamMember,
  changeMyName,
  changePassword,
  clearSampleData,
  removeTeamMember,
  setMemberPassword,
} from "@/actions/team";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Chip, describe, Field, FieldGroup, Input } from "@/components/ui/form";
import { Ltr } from "@/components/ui/text";
import type { AdminRole } from "@/db/schema";
import { ConfirmButton } from "./confirm-button";
import { useAction } from "./use-action";
import { useAdminText } from "./use-admin-text";

export type TeamMember = { id: string; fullName: string; email: string; role: AdminRole; canSignIn: boolean };

const ROLES: AdminRole[] = ["coordinator", "media", "president"];

export function TeamList({ members, currentId }: { members: TeamMember[]; currentId: string }) {
  const text = useAdminText();
  const t = text.team;
  return (
    <ul className="-my-4 divide-y divide-line">
      {members.map((member) => (
        <li key={member.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 font-extrabold">
              <bdi>{member.fullName}</bdi>
              <Badge tone={member.role === "president" ? "ink" : "neutral"}>{text.roles[member.role]}</Badge>
              {member.id === currentId && <Badge tone="green">{t.you}</Badge>}
              {!member.canSignIn && <Badge tone="red">{t.cannotSignIn}</Badge>}
            </p>
            <p className="text-ink-soft">
              <Ltr className="break-all">{member.email}</Ltr>
            </p>
          </div>
          {member.id !== currentId && (
            <div className="flex flex-wrap gap-2">
              <SetPassword member={member} />
              <ConfirmButton
                variant="danger-ghost"
                label={t.remove}
                question={t.removeConfirm(member.fullName)}
                action={() => removeTeamMember(member.id)}
                success={t.removed}
              >
                {t.remove}
              </ConfirmButton>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function SetPassword({ member }: { member: TeamMember }) {
  const text = useAdminText();
  const t = text.team;
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const { pending, run } = useAction();
  const id = `password-${member.id}`;

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <KeyRound aria-hidden className="size-4.5" />
        {t.setPassword}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t.setPasswordTitle(member.fullName)}
        closeLabel={text.common.close}
      >
        <form
          noValidate
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            const value = String(new FormData(event.currentTarget).get("password") ?? "");
            run(() => setMemberPassword(member.id, value), {
              success: t.passwordSaved,
              onSuccess: () => {
                setError(undefined);
                setOpen(false);
              },
              onError: (message) => {
                setError(message);
                return true;
              },
            });
          }}
        >
          <Field id={id} label={t.password} hint={t.passwordHint} error={error}>
            <Input
              {...describe(id, { hint: t.passwordHint, error })}
              name="password"
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              className="rtl:text-end"
            />
          </Field>
          <Button type="submit" size="lg" className="w-full" pending={pending}>
            {text.common.save}
          </Button>
        </form>
      </Dialog>
    </>
  );
}

/** Shared behaviour of the two forms on this page: send, show errors by field, clear when saved. */
function useTeamForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { pending, run } = useAction();

  const submit =
    (
      action: typeof addTeamMember | typeof changePassword,
      success: string | ((data: { message: string }) => string),
    ) =>
    (event: SubmitEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      run(() => action(form) as ReturnType<typeof addTeamMember>, {
        success,
        onSuccess: () => {
          setErrors({});
          formRef.current?.reset();
        },
        onError: (_, fields) => {
          setErrors(fields);
          return Object.keys(fields).length > 0;
        },
      });
    };

  return { formRef, errors, pending, submit };
}

export function AddMember() {
  const text = useAdminText();
  const t = text.team;
  const { formRef, errors, pending, submit } = useTeamForm();

  return (
    <form ref={formRef} noValidate className="space-y-5" onSubmit={submit(addTeamMember, ({ message }) => message)}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="member-name" label={t.name} error={errors.fullName}>
          <Input {...describe("member-name", { error: errors.fullName })} name="fullName" autoComplete="off" />
        </Field>
        <Field id="member-email" label={t.email} error={errors.email}>
          <Input
            {...describe("member-email", { error: errors.email })}
            name="email"
            type="email"
            dir="ltr"
            autoComplete="off"
            className="rtl:text-end"
          />
        </Field>
      </div>
      <FieldGroup id="member-role" label={t.role}>
        <div className="grid gap-2">
          {ROLES.map((role) => (
            <Chip
              key={role}
              type="radio"
              name="role"
              value={role}
              defaultChecked={role === "coordinator"}
              shape="box"
            >
              <span>
                {text.roles[role]}
                <span className="block text-sm font-medium text-ink-soft">{text.roleHints[role]}</span>
              </span>
            </Chip>
          ))}
        </div>
      </FieldGroup>
      <Field id="member-password" label={t.password} hint={t.passwordHint} error={errors.password}>
        <Input
          {...describe("member-password", { hint: t.passwordHint, error: errors.password })}
          name="password"
          dir="ltr"
          autoComplete="off"
          spellCheck={false}
          className="rtl:text-end"
        />
      </Field>
      <Button type="submit" pending={pending}>
        {!pending && <UserPlus aria-hidden className="size-5" />}
        {t.addSubmit}
      </Button>
    </form>
  );
}

export function ChangeName({ name }: { name: string }) {
  const text = useAdminText();
  const t = text.team;
  const { pending, run } = useAction();
  const [error, setError] = useState<string>();

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        run(() => changeMyName(form), {
          success: t.nameSaved,
          onSuccess: () => setError(undefined),
          onError: (message) => {
            setError(message);
            return true;
          },
        });
      }}
    >
      <Field id="my-name" label={t.myName} hint={t.myNameHint} error={error}>
        <Input
          {...describe("my-name", { hint: t.myNameHint, error })}
          name="fullName"
          autoComplete="name"
          maxLength={80}
          defaultValue={name}
        />
      </Field>
      <Button type="submit" variant="outline" className="mt-3" pending={pending}>
        {text.common.save}
      </Button>
    </form>
  );
}

export function ChangePassword() {
  const t = useAdminText().team;
  const { formRef, errors, pending, submit } = useTeamForm();

  return (
    <form
      ref={formRef}
      noValidate
      aria-labelledby="password-title"
      className="mt-6 space-y-5 border-t border-line pt-5"
      onSubmit={submit(changePassword, t.changed)}
    >
      <h3 id="password-title" className="font-extrabold">
        {t.passwordTitle}
      </h3>
      <Field id="current" label={t.current} error={errors.current}>
        <Input
          {...describe("current", { error: errors.current })}
          name="current"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          className="rtl:text-end"
        />
      </Field>
      <Field id="next" label={t.newPassword} error={errors.next}>
        <Input
          {...describe("next", { error: errors.next })}
          name="next"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          className="rtl:text-end"
        />
      </Field>
      <Button type="submit" variant="outline" pending={pending}>
        {t.change}
      </Button>
    </form>
  );
}

export function SampleDataPanel() {
  const t = useAdminText().team;
  return (
    <section className="rounded-xl border border-[#f3c6ce] bg-brand-red-soft p-5">
      <h2 className="text-lg font-extrabold">{t.sampleTitle}</h2>
      <p className="mt-1">{t.sampleBody}</p>
      <ConfirmButton
        className="mt-4"
        label={t.sampleClear}
        question={t.sampleConfirm}
        action={clearSampleData}
        success={t.sampleCleared}
      >
        {t.sampleClear}
      </ConfirmButton>
    </section>
  );
}
