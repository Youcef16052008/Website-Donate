"use client";

import { useState } from "react";
import { logCall } from "@/actions/volunteers";
import { useSiteText } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Chip, ErrorText, Field, FieldGroup, Select, Textarea } from "@/components/ui/form";
import { Phone } from "@/components/ui/text";
import type { CallOutcome, ContactChannel } from "@/db/schema";
import { cn } from "@/lib/cn";
import { outcomeStyle } from "./styles";
import { useAction } from "./use-action";
import { useAdminText } from "./use-admin-text";

export type MissionOption = { id: string; label: string };

export type CallTarget = { id: string; name: string; phone: string; channel: ContactChannel };

type Props = {
  target: CallTarget | null;
  missions: MissionOption[];
  /** The mission the leader is calling for, chosen above the list. */
  missionId?: string;
  onClose: () => void;
};

const OUTCOMES: CallOutcome[] = ["confirmed", "no_answer", "busy_call_later", "declined", "wrong_number"];
const CHANNELS: ContactChannel[] = ["phone_call", "whatsapp", "sms"];

export function LogCallDialog({ target, missions, missionId, onClose }: Props) {
  const t = useAdminText();
  return (
    <Dialog
      open={Boolean(target)}
      onClose={onClose}
      closeLabel={t.common.close}
      title={
        target && (
          <>
            <bdi>{target.name}</bdi>
            <span className="block text-base font-medium text-ink-soft">
              <Phone value={target.phone} />
            </span>
          </>
        )
      }
    >
      {target && (
        <CallForm key={target.id} target={target} missions={missions} missionId={missionId} onSaved={onClose} />
      )}
    </Dialog>
  );
}

function CallForm({
  target,
  missions,
  missionId,
  onSaved,
}: {
  target: CallTarget;
  missions: MissionOption[];
  missionId?: string;
  onSaved: () => void;
}) {
  const text = useAdminText();
  const t = text.logCall;
  const optional = useSiteText().join.optional;
  const { pending, run } = useAction();
  const [channel, setChannel] = useState(target.channel);
  const [outcome, setOutcome] = useState<CallOutcome>();
  const [mission, setMission] = useState(missionId ?? "");
  const [note, setNote] = useState("");
  const [missing, setMissing] = useState(false);

  const hint = mission && (outcome === "confirmed" ? t.confirmedHint : outcome === "declined" ? t.declinedHint : "");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!outcome) return setMissing(true);
        run(
          () => logCall({ volunteerId: target.id, missionId: mission || null, channel, outcome, note }),
          { success: t.saved, onSuccess: onSaved },
        );
      }}
      className="space-y-5"
    >
      <p className="text-ink-soft">{t.afterCall}</p>

      <FieldGroup id="call-outcome" label={t.outcome} error={missing && !outcome ? t.pickOutcome : undefined}>
        <div className="grid gap-2">
          {OUTCOMES.map((value) => {
            const { icon: Icon, color } = outcomeStyle[value];
            return (
              <label
                key={value}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-[#cbd5e1] px-3.5 font-bold transition-colors hover:border-ink-soft has-checked:border-ink has-checked:bg-surface-muted has-checked:ring-1 has-checked:ring-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
              >
                <input
                  type="radio"
                  name="outcome"
                  className="sr-only"
                  checked={outcome === value}
                  onChange={() => setOutcome(value)}
                />
                <Icon aria-hidden className={cn("size-5.5", color)} />
                {text.outcomes[value]}
              </label>
            );
          })}
        </div>
        {hint && <p className="mt-2 text-sm font-semibold text-ink-soft">{hint}</p>}
      </FieldGroup>

      <Field id="call-mission" label={t.mission}>
        <Select id="call-mission" value={mission} onChange={(event) => setMission(event.target.value)}>
          <option value="">{text.directory.noMission}</option>
          {missions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>

      <FieldGroup id="call-channel" label={t.channel}>
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map((value) => (
            <Chip
              key={value}
              type="radio"
              name="channel"
              checked={channel === value}
              onChange={() => setChannel(value)}
            >
              {text.channels[value]}
            </Chip>
          ))}
        </div>
      </FieldGroup>

      <Field id="call-note" label={t.note} optional={optional}>
        <Textarea
          id="call-note"
          rows={2}
          maxLength={500}
          className="min-h-20!"
          placeholder={t.notePlaceholder}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>

      <div aria-live="polite" className="sr-only">
        {missing && !outcome && <ErrorText>{t.pickOutcome}</ErrorText>}
      </div>
      <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-line bg-surface px-5 pt-3 pb-5">
        <Button type="submit" size="lg" className="w-full" pending={pending}>
          {t.submit}
        </Button>
      </div>
    </form>
  );
}
