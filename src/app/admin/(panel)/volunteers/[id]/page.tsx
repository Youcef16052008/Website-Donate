import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { BackLink, Panel } from "@/components/admin/page-parts";
import {
  ContactBar,
  DeleteVolunteer,
  EditVolunteer,
  IssueCertificate,
  MembershipSelect,
  NotesForm,
} from "@/components/admin/profile-actions";
import { attendanceTone, channelIcon, outcomeStyle, volunteerTone } from "@/components/admin/styles";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Ltr, Phone } from "@/components/ui/text";
import { requireAdmin } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { ageFrom, formatAgo, formatDateOnly, formatDay, formatTime } from "@/lib/dates";
import { placeLabel } from "@/lib/geo";
import { getAdminText, getLocale, getSiteText } from "@/lib/locale";
import { messageUrl } from "@/lib/messages";
import { isUuid, type Availability, type Skill } from "@/lib/options";
import { can } from "@/lib/permissions";
import { getCallableMissions, getVolunteerProfile } from "@/lib/queries/admin";
import { baseUrl } from "@/lib/request";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminText()).directory.title };
}

export default async function VolunteerPage({ params }: PageProps<"/admin/volunteers/[id]">) {
  const admin = await requireAdmin("volunteers");
  const { id } = await params;
  const [locale, text, site, profile, missions, url] = await Promise.all([
    getLocale(),
    getAdminText(),
    getSiteText(),
    isUuid(id) ? getVolunteerProfile(id) : null,
    getCallableMissions(),
    baseUrl(),
  ]);
  if (!profile) notFound();

  const t = text.profile;
  const { volunteer, calls, assignments, certificates } = profile;
  const comma = locale === "ar" ? "، " : ", ";
  const missionTitle = (row: { titleAr: string; titleEn: string }) => (locale === "ar" ? row.titleAr : row.titleEn);
  const age = volunteer.birthDate ? ageFrom(volunteer.birthDate) : null;

  const details: [string, ReactNode][] = [
    [t.place, placeLabel(volunteer.wilaya, volunteer.commune, locale)],
    [t.job, volunteer.academicOrJob && <bdi>{volunteer.academicOrJob}</bdi>],
    [
      t.birth,
      volunteer.birthDate && age !== null && (
        <>
          {formatDateOnly(volunteer.birthDate, locale)}
          {comma}
          {t.age(age)}
          {age < 18 && (
            <Badge tone="red" className="ms-2">
              {t.minor}
            </Badge>
          )}
        </>
      ),
    ],
    [t.gender, volunteer.gender && site.options.gender[volunteer.gender]],
    [
      t.blood,
      volunteer.bloodGroup &&
        (volunteer.bloodGroup === "Unknown" ? null : <Ltr>{volunteer.bloodGroup}</Ltr>),
    ],
    [t.skills, volunteer.skills.map((skill) => site.options.skills[skill as Skill] ?? skill).join(comma)],
    [
      t.availability,
      volunteer.availability.map((slot) => site.options.availability[slot as Availability] ?? slot).join(comma),
    ],
    [t.email, volunteer.email && <Ltr className="break-all">{volunteer.email}</Ltr>],
    [t.joined, formatDay(volunteer.createdAt, locale, { weekday: false, year: true })],
  ];

  return (
    <>
      <BackLink href="/admin">{t.back}</BackLink>

      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold">
              <bdi>{volunteer.fullName}</bdi>
            </h1>
            <Badge tone={volunteerTone[volunteer.status]}>{text.volunteerStatus[volunteer.status]}</Badge>
          </div>
          <p className="mt-1 flex flex-wrap gap-x-4 text-lg font-semibold">
            <Phone value={volunteer.phone} />
            <Ltr className="font-medium text-ink-soft">{volunteer.memberCode}</Ltr>
            <span className="font-medium text-ink-soft">{site.missions.hours(volunteer.totalHours)}</span>
          </p>
        </div>
        <ContactBar
          volunteer={{
            id: volunteer.id,
            name: volunteer.fullName,
            phone: volunteer.phone,
            hasWhatsapp: volunteer.hasWhatsapp,
          }}
          missions={missions.map((mission) => ({
            id: mission.id,
            label: `${missionTitle(mission)} (${formatDay(mission.startsAt, locale, { weekday: false })})`,
          }))}
          messageUrl={messageUrl(volunteer, { t: text, locale, sender: admin.fullName, baseUrl: url })}
        />
      </header>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="space-y-5">
          <Panel title={t.calls}>
            {calls.length ? (
              <ol className="space-y-5">
                {calls.map((call, i) => {
                  const { icon: Icon, color } = outcomeStyle[call.outcome];
                  const Channel = channelIcon[call.channel];
                  return (
                    <li key={call.id} className="relative flex gap-4">
                      {i < calls.length - 1 && (
                        <span aria-hidden className="absolute start-[1.0625rem] top-9 -bottom-5 w-0.5 bg-line" />
                      )}
                      <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface">
                        <Icon aria-hidden className={cn("size-5", color)} />
                      </span>
                      <div className="min-w-0 pt-1">
                        <p className="font-bold">
                          {text.outcomes[call.outcome]}
                          {call.missionAr && call.missionEn && (
                            <span className="font-medium text-ink-soft">
                              {comma}
                              <bdi>{locale === "ar" ? call.missionAr : call.missionEn}</bdi>
                            </span>
                          )}
                        </p>
                        <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-ink-soft">
                          <Channel aria-label={text.channels[call.channel]} className="size-3.5" />
                          {text.directory.lastCall(
                            call.by ?? text.common.formerMember,
                            formatAgo(call.at, locale),
                          )}
                          <span className="tabular-nums">
                            ({formatDay(call.at, locale, { weekday: false })} {formatTime(call.at)})
                          </span>
                        </p>
                        {call.note && (
                          <p className="mt-1">
                            <bdi>{call.note}</bdi>
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-ink-soft">{t.noCalls}</p>
            )}
          </Panel>

          <Panel title={t.missions}>
            {assignments.length ? (
              <ul className="-my-3 divide-y divide-line">
                {assignments.map((row) => (
                  <li key={row.id}>
                    <Link
                      href={`/admin/missions/${row.missionId}`}
                      className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 hover:underline"
                    >
                      <span>
                        <span className="block font-bold">{missionTitle(row)}</span>
                        <span className="block text-sm text-ink-soft">
                          {formatDay(row.startsAt, locale, { year: true })}
                        </span>
                      </span>
                      <span className="flex items-center gap-3">
                        {row.hours > 0 && <span className="text-sm font-bold">{site.missions.hours(row.hours)}</span>}
                        <Badge tone={attendanceTone[row.attendance]}>{text.missions.attendance[row.attendance]}</Badge>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-soft">{t.noMissions}</p>
            )}
          </Panel>

          <Panel
            title={t.certificates}
            action={<IssueCertificate volunteerId={volunteer.id} hours={volunteer.totalHours} />}
          >
            {certificates.length ? (
              <ul className="-my-3 divide-y divide-line">
                {certificates.map((certificate) => (
                  <li
                    key={certificate.id}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"
                  >
                    <div>
                      <p className="font-bold">
                        <bdi>{certificate.title}</bdi>
                      </p>
                      <p className="text-sm text-ink-soft">
                        {site.missions.hours(certificate.hoursCertified)}
                        {comma}
                        {formatDateOnly(certificate.issuedAt, locale)}
                        {comma}
                        <Ltr>{certificate.verificationCode}</Ltr>
                      </p>
                    </div>
                    <ButtonLink href={`/verify/${certificate.verificationCode}`} variant="outline" target="_blank">
                      {text.certificates.view}
                    </ButtonLink>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-soft">{t.noCertificates}</p>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel className="space-y-5">
            <MembershipSelect id={volunteer.id} status={volunteer.status} />
            <NotesForm id={volunteer.id} notes={volunteer.internalNotes ?? ""} />
          </Panel>

          <Panel title={t.details}>
            <dl className="space-y-3.5">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-ink-soft">{label}</dt>
                  <dd className={value ? "font-semibold" : "text-ink-soft"}>{value || text.common.unknown}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              <EditVolunteer
                volunteer={{
                  id: volunteer.id,
                  fullName: volunteer.fullName,
                  phone: volunteer.phone,
                  hasWhatsapp: volunteer.hasWhatsapp,
                  email: volunteer.email ?? "",
                  gender: volunteer.gender ?? "",
                  birthDate: volunteer.birthDate ?? "",
                  wilaya: volunteer.wilaya,
                  commune: volunteer.commune,
                  academicOrJob: volunteer.academicOrJob ?? "",
                  bloodGroup: volunteer.bloodGroup ?? "",
                  skills: volunteer.skills,
                  availability: volunteer.availability,
                }}
              />
              {can(admin.role, "team") && <DeleteVolunteer id={volunteer.id} name={volunteer.fullName} />}
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
