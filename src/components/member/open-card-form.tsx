"use client";

import { useActionState, useEffect, useRef } from "react";
import { openCard, type LoginState } from "@/actions/member";
import { useSiteText } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { describe, ErrorText, Field, Input } from "@/components/ui/form";

export function OpenCardForm() {
  const t = useSiteText().member;
  const formRef = useRef<HTMLFormElement>(null);

  const [state, action, pending] = useActionState(async (previous: LoginState, form: FormData) => {
    try {
      // On success the cookie changes, so the page re-renders by itself and shows the card.
      return { ...(await openCard(previous, form)), values: form };
    } catch {
      return { error: t.errors.network, values: form };
    }
  }, {} as LoginState & { values?: FormData });

  useEffect(() => {
    if (state.error) formRef.current?.querySelector<HTMLInputElement>("[aria-invalid=true], input")?.focus();
  }, [state]);

  const phoneError = state.field === "phone" ? state.error : undefined;
  const codeError = state.field === "code" ? state.error : undefined;

  return (
    <form ref={formRef} action={action} noValidate className="space-y-5">
      <Field id="card-phone" label={t.phone} error={phoneError}>
        <Input
          {...describe("card-phone", { error: phoneError })}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          placeholder="0550 12 34 56"
          className="tabular-nums rtl:text-end"
          defaultValue={String(state.values?.get("phone") ?? "")}
          required
        />
      </Field>
      <Field id="card-code" label={t.code} error={codeError}>
        <Input
          {...describe("card-code", { error: codeError })}
          name="code"
          dir="ltr"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="AJAS-7F3A21"
          className="uppercase tabular-nums placeholder:normal-case rtl:text-end"
          defaultValue={String(state.values?.get("code") ?? "")}
          required
        />
      </Field>
      <div aria-live="assertive">{state.error && !state.field && <ErrorText>{state.error}</ErrorText>}</div>
      <Button type="submit" size="lg" className="w-full" pending={pending}>
        {pending ? t.loggingIn : t.login}
      </Button>
    </form>
  );
}
