"use client";

import { Award, Check, Link2, Phone as PhoneIcon, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { issueForMission } from "@/actions/certificates";
import { addToMission, deleteMission, removeFromMission, setAttendance } from "@/actions/missions";
import { Button, buttonClass } from "@/components/ui/button";
import { describe, Field, Input, Select } from "@/components/ui/form";
import { Ltr, Phone } from "@/components/ui/text";
import type { AttendanceStatus } from "@/db/schema";
import { ConfirmButton } from "./confirm-button";
import { useAction, useLiveRefresh } from "./use-action";
import { useAdminText } from "./use-admin-text";

export type RosterRow = {
  id: string;
  volunteerId: string;
  name: string;
  phone: string;
  code: string;
  attendance: AttendanceStatus;
  /** "4 hours, 08:12" once they have arrived. */
  arrival: string | null;
  hasCertificate: boolean;
};

const ATTENDANCE: AttendanceStatus[] = ["applied", "confirmed", "attended", "no_show"];

export function Roster({ rows }: { rows: RosterRow[] }) {
  const t = useAdminText().missions;
  useLiveRefresh();
  if (!rows.length) return <p className="text-ink-soft">{t.rosterEmpty}</p>;
  return (
    <ul className="-my-4 divide-y divide-line">
      {rows.map((row) => (
        <RosterItem key={row.id} row={row} />
      ))}
    </ul>
  );
}

function RosterItem({ row }: { row: RosterRow }) {
  const t = useAdminText().missions;
  const { pending, run } = useAction();
  return (
    <li className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 font-extrabold">
          <Link href={`/admin/volunteers/${row.volunteerId}`} className="underline-offset-4 hover:underline">
            <bdi>{row.name}</bdi>
          </Link>
          {row.hasCertificate && (
            <Award aria-label={t.issuedAll(1)} className="size-4.5 text-brand-green" strokeWidth={2.25} />
          )}
        </p>
        <p className="flex flex-wrap gap-x-3 text-sm text-ink-soft">
          <Phone value={row.phone} />
          <Ltr>{row.code}</Ltr>
          {row.arrival && <span className="font-bold text-brand-green-hover">{row.arrival}</span>}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {row.attendance === "applied" && (
          <Button
            variant="green"
            pending={pending}
            onClick={() => run(() => setAttendance(row.id, "confirmed"), { success: t.attendanceSaved })}
          >
            {!pending && <Check aria-hidden className="size-4.5" strokeWidth={2.5} />}
            {t.attendance.confirmed}
          </Button>
        )}
        <Select
          aria-label={t.attendanceLabel(row.name)}
          className="grow sm:w-40"
          value={row.attendance}
          disabled={pending}
          onChange={(event) =>
            run(() => setAttendance(row.id, event.target.value as AttendanceStatus), {
              success: t.attendanceSaved,
            })
          }
        >
          {ATTENDANCE.map((value) => (
            <option key={value} value={value}>
              {t.attendance[value]}
            </option>
          ))}
        </Select>
        <a
          href={`tel:${row.phone}`}
          aria-label={`${t.callVolunteers}: ${row.name}`}
          className={buttonClass("green-soft", "icon")}
        >
          <PhoneIcon aria-hidden className="size-4.5" />
        </a>
        {row.attendance !== "attended" && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`${t.remove}: ${row.name}`}
            title={t.remove}
            disabled={pending}
            onClick={() => run(() => removeFromMission(row.id), { success: t.removed })}
          >
            <X aria-hidden className="size-5" />
          </Button>
        )}
      </div>
    </li>
  );
}

export function AddByCode({ missionId }: { missionId: string }) {
  const t = useAdminText().missions;
  const { pending, run } = useAction();
  const [error, setError] = useState<string>();
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const code = String(new FormData(event.currentTarget).get("code") ?? "");
        run(() => addToMission(missionId, code), {
          success: ({ message }) => message,
          onSuccess: () => {
            setError(undefined);
            formRef.current?.reset();
          },
          onError: (message) => {
            setError(message);
            return true;
          },
        });
      }}
    >
      <Field id="add-code" label={t.addByCode} error={error}>
        <span className="flex gap-2">
          <Input
            {...describe("add-code", { error })}
            name="code"
            dir="ltr"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="AJAS-7F3A21"
            className="uppercase tabular-nums rtl:text-end"
          />
          <Button type="submit" variant="outline" className="h-12" pending={pending}>
            {!pending && <UserPlus aria-hidden className="size-5" />}
            {t.add}
          </Button>
        </span>
      </Field>
    </form>
  );
}

export function IssueAll({ missionId, due }: { missionId: string; due: number }) {
  const t = useAdminText().missions;
  const { pending, run } = useAction();
  return (
    <div className="rounded-xl bg-brand-green-soft p-4">
      <Button
        variant="green"
        className="w-full"
        pending={pending}
        onClick={() => run(() => issueForMission(missionId), { success: ({ issued }) => t.issuedAll(issued) })}
      >
        {!pending && <Award aria-hidden className="size-5" />}
        {t.issueAll(due)}
      </Button>
      <p className="mt-2 text-sm">{t.issueAllHint}</p>
    </div>
  );
}

export function CopyLink({ path }: { path: string }) {
  const t = useAdminText().common;
  const { run } = useAction();
  return (
    <Button
      variant="outline"
      className="w-full"
      onClick={() =>
        run(
          async () => {
            await navigator.clipboard.writeText(`${window.location.origin}${path}`);
            return { ok: true as const };
          },
          { success: t.copied },
        )
      }
    >
      <Link2 aria-hidden className="size-5" />
      {t.copy}
    </Button>
  );
}

export function DeleteMission({ id }: { id: string }) {
  const t = useAdminText().missions;
  const router = useRouter();
  return (
    <ConfirmButton
      variant="danger-ghost"
      className="w-full"
      label={t.delete}
      question={t.deleteConfirm}
      action={() => deleteMission(id)}
      success={t.deleted}
      onSuccess={() => router.replace("/admin/missions")}
    >
      {t.delete}
    </ConfirmButton>
  );
}
