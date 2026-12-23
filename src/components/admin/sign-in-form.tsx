"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import { createPresident, signIn } from "@/actions/team";
import { Button } from "@/components/ui/button";
import { describe, ErrorText, Field, Input } from "@/components/ui/form";
import { useAdminText } from "./use-admin-text";

/** Signs the team in, or creates the first account when nobody can sign in yet. */
export function SignInForm({ setup, needsKey = false }: { setup: boolean; needsKey?: boolean }) {
  const text = useAdminText();
  const t = text.login;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [fields, setFields] = useState<Record<string, string>>({});

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    startTransition(async () => {
      try {
        const result = await (setup ? createPresident : signIn)(new FormData(form));
        if (result.ok) return router.replace(result.home);
        setFields(result.fields ?? {});
        setError(result.fields ? undefined : result.error);
        const first = result.fields ? Object.keys(result.fields)[0] : "password";
        (form.elements.namedItem(first) as HTMLElement | null)?.focus();
      } catch {
        setError(text.common.networkError);
      }
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {setup && (
        <Field id="fullName" label={t.name} error={fields.fullName}>
          <Input {...describe("fullName", { error: fields.fullName })} name="fullName" autoComplete="name" />
        </Field>
      )}
      {setup && needsKey && (
        <Field id="setupKey" label={t.setupKey} hint={t.setupKeyHint} error={fields.setupKey}>
          <Input
            {...describe("setupKey", { hint: true, error: fields.setupKey })}
            name="setupKey"
            type="password"
            dir="ltr"
            autoComplete="off"
            className="rtl:text-end"
          />
        </Field>
      )}
      <Field id="email" label={t.email} error={fields.email}>
        <Input
          {...describe("email", { error: fields.email })}
          name="email"
          type="email"
          dir="ltr"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          className="rtl:text-end"
        />
      </Field>
      <Field
        id="password"
        label={t.password}
        hint={setup ? t.passwordHint : undefined}
        error={fields.password}
      >
        <Input
          {...describe("password", { hint: setup, error: fields.password })}
          name="password"
          type="password"
          dir="ltr"
          autoComplete={setup ? "new-password" : "current-password"}
          className="rtl:text-end"
        />
      </Field>
      <div aria-live="assertive">{error && <ErrorText>{error}</ErrorText>}</div>
      <Button type="submit" size="lg" className="w-full" pending={pending}>
        {setup ? t.setupSubmit : pending ? t.submitting : t.submit}
      </Button>
    </form>
  );
}
