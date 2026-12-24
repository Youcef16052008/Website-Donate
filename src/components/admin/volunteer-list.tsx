"use client";

import { Check, ClipboardPen, MessageCircle, MessageSquareText, Phone as PhoneIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { setVolunteerStatus } from "@/actions/volunteers";
import { useLocale } from "@/components/locale-provider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Ltr, Phone } from "@/components/ui/text";
import type { AttendanceStatus, CallOutcome, ContactChannel, VolunteerStatus } from "@/db/schema";
import { cn } from "@/lib/cn";
import { LogCallDialog, type CallTarget, type MissionOption } from "./log-call-dialog";
import { attendanceTone, channelIcon, outcomeStyle, volunteerTone } from "./styles";
import { useAction, useLiveRefresh } from "./use-action";
import { useAdminText } from "./use-admin-text";

export type CallSummary = {
  outcome: CallOutcome;
  channel: ContactChannel;
  note: string | null;
  /** "Nadia, 2 hours ago", written on the server so it never differs between devices. */
  byline: string;
  aboutThisMission: boolean;
};

export type VolunteerItem = {
  id: string;
  name: string;
  phone: string;
  code: string;
  hasWhatsapp: boolean;
  status: VolunteerStatus;
  about: string;
  skills: string[];
  availability: string[];
  blood: string | null;
  assignment: AttendanceStatus | null;
  call: CallSummary | null;
  /** WhatsApp or SMS link with the message already written. */
  messageUrl: string;
};

export function VolunteerList({
  volunteers,
  missions,
  missionId,
}: {
  volunteers: VolunteerItem[];
  missions: MissionOption[];
  missionId?: string;
}) {
  const [target, setTarget] = useState<CallTarget | null>(null);
  useLiveRefresh(Boolean(target));

  return (
    <>
      <ul className="space-y-3">
        {volunteers.map((volunteer) => (
          <VolunteerCard
            key={volunteer.id}
            volunteer={volunteer}
            onContact={(channel) =>
              setTarget({ id: volunteer.id, name: volunteer.name, phone: volunteer.phone, channel })
            }
          />
        ))}
      </ul>
      <LogCallDialog target={target} missions={missions} missionId={missionId} onClose={() => setTarget(null)} />
    </>
  );
}

function VolunteerCard({
  volunteer,
  onContact,
}: {
  volunteer: VolunteerItem;
  onContact: (channel: ContactChannel) => void;
}) {
  const text = useAdminText();
  const t = text.directory;
  const comma = useLocale() === "ar" ? "، " : ", ";
  const { pending, run } = useAction();
  const messageChannel: ContactChannel = volunteer.hasWhatsapp ? "whatsapp" : "sms";
  // Already said yes for this mission: calling again would be the mistake this list prevents.
  const settled = volunteer.assignment === "confirmed" || volunteer.assignment === "attended";

  return (
    <li className="rounded-xl border border-line bg-surface p-4 shadow-card">
      <div className="grid gap-x-6 gap-y-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h2 className="text-lg/7 font-extrabold">
              <Link
                href={`/admin/volunteers/${volunteer.id}`}
                aria-label={t.openProfile(volunteer.name)}
                className="underline-offset-4 hover:underline"
              >
                <bdi>{volunteer.name}</bdi>
              </Link>
            </h2>
            <Badge tone={volunteerTone[volunteer.status]}>{text.volunteerStatus[volunteer.status]}</Badge>
            {volunteer.assignment && (
              <Badge tone={attendanceTone[volunteer.assignment]}>{t.forMission[volunteer.assignment]}</Badge>
            )}
          </div>
          <p className="mt-0.5 flex flex-wrap gap-x-3 font-semibold">
            <Phone value={volunteer.phone} />
            <Ltr className="font-medium text-ink-soft">{volunteer.code}</Ltr>
          </p>
          <p className="text-ink-soft">
            <bdi>{volunteer.about}</bdi>
          </p>
          {(volunteer.skills.length > 0 || volunteer.availability.length > 0 || volunteer.blood) && (
            <p className="mt-1.5 text-sm text-ink-soft">
              {volunteer.skills.length > 0 && (
                <strong className="font-bold text-ink">{volunteer.skills.join(comma)}</strong>
              )}
              {volunteer.skills.length > 0 && volunteer.availability.length > 0 && comma}
              {volunteer.availability.join(comma)}
              {volunteer.blood && (
                <>
                  {comma}
                  <Ltr>{volunteer.blood}</Ltr>
                </>
              )}
            </p>
          )}
        </div>

        <LastCall call={volunteer.call} />

        <div className="grid grid-cols-3 gap-2 lg:w-88">
          <a
            href={`tel:${volunteer.phone}`}
            onClick={() => onContact("phone_call")}
            className={buttonClass(settled ? "green-soft" : "green", "tight")}
          >
            <PhoneIcon aria-hidden className="size-4.5" />
            {t.call}
          </a>
          <a
            href={volunteer.messageUrl}
            target={volunteer.hasWhatsapp ? "_blank" : undefined}
            rel="noreferrer"
            title={volunteer.hasWhatsapp ? undefined : t.noWhatsapp}
            onClick={() => onContact(messageChannel)}
            className={buttonClass("green-soft", "tight")}
          >
            {volunteer.hasWhatsapp ? (
              <MessageCircle aria-hidden className="size-4.5" />
            ) : (
              <MessageSquareText aria-hidden className="size-4.5" />
            )}
            {volunteer.hasWhatsapp ? t.whatsapp : "SMS"}
          </a>
          <Button variant="outline" size="tight" onClick={() => onContact("phone_call")}>
            <ClipboardPen aria-hidden className="size-4.5" />
            {t.log}
          </Button>
          {volunteer.status === "pending" && (
            <Button
              variant="ink"
              className="col-span-3"
              pending={pending}
              onClick={() =>
                run(() => setVolunteerStatus(volunteer.id, "active"), { success: t.approved(volunteer.name) })
              }
            >
              {!pending && <Check aria-hidden className="size-5" strokeWidth={2.5} />}
              {t.approve}
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}

function LastCall({ call }: { call: CallSummary | null }) {
  const text = useAdminText();
  if (!call) {
    return (
      <p className="rounded-lg border border-dashed border-[#cbd5e1] px-3 py-2 text-sm font-semibold text-ink-soft">
        {text.directory.neverCalled}
      </p>
    );
  }

  const { icon: Icon, color } = outcomeStyle[call.outcome];
  const Channel = channelIcon[call.channel];
  // Ported from LastCallLine (volunteer-club-system-blueprint.zip): a call
  // already made about THIS mission gets an unmissable crimson warning so a
  // second coordinator doesn't dial again. Confirmed stays green.
  const alreadyForMission = call.aboutThisMission && call.outcome !== "confirmed";
  return (
    <div
      className={cn(
        "rounded-lg px-3 py-2",
        call.outcome === "confirmed"
          ? "bg-brand-green-soft"
          : alreadyForMission
            ? "border-s-2 border-brand-red bg-brand-red-soft text-brand-red-hover"
            : "bg-surface-muted",
      )}
    >
      {alreadyForMission && (
        <p className="mb-1 text-sm font-bold">{text.directory.alreadyCalledForMission}</p>
      )}
      <p className="flex items-center gap-2 font-bold">
        <Icon aria-hidden className={cn("size-5 shrink-0", color)} />
        <span>
          {text.outcomes[call.outcome]}
          {call.aboutThisMission && (
            <span className="text-sm font-medium text-ink-soft"> {text.directory.aboutThisMission}</span>
          )}
        </span>
      </p>
      <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-soft">
        <Channel aria-label={text.channels[call.channel]} className="size-3.5 shrink-0" />
        {call.byline}
      </p>
      {call.note && (
        <p className="mt-0.5 line-clamp-2 text-sm">
          <bdi>{call.note}</bdi>
        </p>
      )}
    </div>
  );
}
