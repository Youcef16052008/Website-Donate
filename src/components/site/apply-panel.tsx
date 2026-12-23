"use client";

import { CircleCheck, Clock } from "lucide-react";
import { useState, useTransition } from "react";
import { applyToMission, withdrawFromMission, type ApplyState } from "@/actions/member";
import { useSiteText } from "@/components/locale-provider";
import { Button, ButtonLink } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/form";
import type { AttendanceStatus, MissionStatus } from "@/db/schema";

type Props = {
  missionId: string;
  status: MissionStatus;
  /** Past its end time, even if nobody marked it completed yet. */
  over: boolean;
  isMember: boolean;
  attendance: AttendanceStatus | null;
};

function Message({ title, body, positive = false }: { title: string; body: string; positive?: boolean }) {
  return (
    <div className="flex gap-3">
      {positive && <CircleCheck aria-hidden className="mt-1 size-6 shrink-0 text-brand-green" />}
      <div>
        <h2 className="text-lg font-extrabold">{title}</h2>
        <p className="mt-0.5 text-ink-soft">{body}</p>
      </div>
    </div>
  );
}

export function ApplyPanel({ missionId, status, over, isMember, attendance }: Props) {
  const text = useSiteText();
  const t = text.apply;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  const run = (action: (id: string) => Promise<ApplyState>) =>
    startTransition(async () => {
      try {
        setError((await action(missionId)).error);
      } catch {
        setError(text.join.errors.network);
      }
    });

  const content = () => {
    if (attendance === "attended") return <Message positive title={t.attended} body={t.attendedBody} />;
    if (status === "completed" || over) return <Message title={t.completed} body={t.completedBody} />;

    if (attendance === "applied" || attendance === "confirmed") {
      const confirmed = attendance === "confirmed";
      return (
        <>
          <div className="flex gap-3">
            {confirmed ? (
              <CircleCheck aria-hidden className="mt-1 size-6 shrink-0 text-brand-green" />
            ) : (
              <Clock aria-hidden className="mt-1 size-6 shrink-0 text-ink-soft" />
            )}
            <div>
              <h2 className="text-lg font-extrabold">{confirmed ? t.confirmed : t.applied}</h2>
              <p className="mt-0.5 text-ink-soft">{confirmed ? t.confirmedBody : t.appliedBody}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink href="/member" variant="ink">
              {text.nav.card}
            </ButtonLink>
            <Button variant="ghost" pending={pending} onClick={() => run(withdrawFromMission)}>
              {t.withdraw}
            </Button>
          </div>
        </>
      );
    }

    if (status === "full") return <Message title={t.full} body={t.fullBody} />;

    if (isMember) {
      return (
        <>
          <Message title={t.title} body={t.appliedBody} />
          <Button size="lg" className="mt-4 w-full" pending={pending} onClick={() => run(applyToMission)}>
            {pending ? t.sending : t.button}
          </Button>
        </>
      );
    }

    return (
      <>
        <Message title={t.title} body={t.guestBody} />
        <div className="mt-4 grid gap-2">
          <ButtonLink href={`/join?mission=${missionId}`} size="lg">
            {t.guestJoin}
          </ButtonLink>
          <ButtonLink href={`/member?next=/missions/${missionId}`} variant="ghost">
            {t.guestLogin}
          </ButtonLink>
        </div>
      </>
    );
  };

  return (
    <div aria-live="polite" className="rounded-xl border border-line bg-surface p-5 shadow-card">
      {content()}
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}
