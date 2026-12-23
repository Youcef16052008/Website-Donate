import Form from "next/form";
import { Button } from "@/components/ui/button";
import { describe, Field, Input } from "@/components/ui/form";
import { getSiteText } from "@/lib/locale";

/** A plain GET form, so checking a certificate works even before JavaScript loads. */
export async function VerifyForm({ defaultValue, error }: { defaultValue?: string; error?: string }) {
  const t = (await getSiteText()).verify;
  return (
    <Form action="/verify" className="space-y-4">
      <Field id="code" label={t.label} error={error}>
        <Input
          {...describe("code", { error })}
          name="code"
          dir="ltr"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="CERT-AJAS-2026-A1B2C"
          className="uppercase tabular-nums placeholder:normal-case rtl:text-end"
          defaultValue={defaultValue}
          required
        />
      </Field>
      <Button type="submit" size="lg" className="w-full">
        {t.button}
      </Button>
    </Form>
  );
}
