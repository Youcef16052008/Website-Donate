import type { Metadata } from "next";
import { DirectoryFilters } from "@/components/admin/directory-filters";
import { VolunteerList, type VolunteerItem } from "@/components/admin/volunteer-list";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/text";
import { requireAdmin } from "@/lib/auth";
import { formatAgo, formatDay } from "@/lib/dates";
import { communeLabel, placeLabel } from "@/lib/geo";
import { getAdminText, getLocale, getSiteText } from "@/lib/locale";
import { messageUrl } from "@/lib/messages";
import type { Availability, Skill } from "@/lib/options";
import { getCallableMissions, getDirectoryFacets, listVolunteers, parseFilters } from "@/lib/queries/admin";
import { baseUrl } from "@/lib/request";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminText()).directory.title };
}

export default async function DirectoryPage({ searchParams }: PageProps<"/admin">) {
  const admin = await requireAdmin("volunteers");
  const filters = parseFilters(await searchParams);
  const [locale, text, site, facets, missions, url] = await Promise.all([
    getLocale(),
    getAdminText(),
    getSiteText(),
    getDirectoryFacets(),
    getCallableMissions(),
    baseUrl(),
  ]);
  const t = text.directory;

  const mission = missions.find(({ id }) => id === filters.mission);
  // A mission that has since closed can't be called for any more.
  const result = await listVolunteers({ ...filters, mission: mission?.id });
  const comma = locale === "ar" ? "، " : ", ";

  const missionOptions = missions.map((item) => ({
    id: item.id,
    label: `${locale === "ar" ? item.titleAr : item.titleEn} (${formatDay(item.startsAt, locale, { weekday: false })}${comma}${item.confirmed}/${item.spotsNeeded})`,
  }));

  const volunteers: VolunteerItem[] = result.rows.map((row) => ({
    id: row.id,
    name: row.fullName,
    phone: row.phone,
    code: row.memberCode,
    hasWhatsapp: row.hasWhatsapp,
    status: row.status,
    about: [row.job, placeLabel(row.wilaya, row.commune, locale)].filter(Boolean).join(comma),
    skills: row.skills.map((skill) => site.options.skills[skill as Skill] ?? skill),
    availability: row.availability.map((slot) => site.options.availability[slot as Availability] ?? slot),
    blood: row.bloodGroup && row.bloodGroup !== "Unknown" ? row.bloodGroup : null,
    assignment: row.assignment,
    call: row.call && {
      outcome: row.call.outcome,
      channel: row.call.channel,
      note: row.call.note,
      byline: t.lastCall(row.call.by ?? text.common.formerMember, formatAgo(row.call.at, locale)),
      aboutThisMission: Boolean(mission) && row.call.missionId === mission?.id,
    },
    messageUrl: messageUrl(row, { t: text, locale, sender: admin.fullName, baseUrl: url, mission }),
  }));

  const exportHref = (() => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (key !== "page" && value) params.set(key, String(value));
    }
    const query = params.toString();
    return query ? `/api/admin/volunteers/export?${query}` : "/api/admin/volunteers/export";
  })();

  const pageHref = (page: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...filters, page })) {
      if (value && !(key === "page" && value === 1)) params.set(key, String(value));
    }
    return `/admin?${params}`;
  };

  return (
    <>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4">
        <h1 className="text-3xl font-extrabold">{t.title}</h1>
        <div className="flex items-center gap-3">
          <p aria-live="polite" className="font-semibold text-ink-soft">
            {t.count(result.total)}
          </p>
          <a href={exportHref} className={buttonClass("outline", "tight")}>
            {t.exportCsv}
          </a>
        </div>
      </div>

      <DirectoryFilters
        values={{
          q: filters.q,
          status: filters.status,
          skill: filters.skill,
          availability: filters.availability,
          commune: filters.commune,
          blood: filters.blood,
          contact: filters.contact,
          mission: mission?.id,
        }}
        counts={facets.byStatus}
        total={facets.total}
        communes={facets.communes
          .map(({ commune, wilaya }) => ({ value: commune, label: communeLabel(wilaya, commune, locale) }))
          .sort((a, b) => a.label.localeCompare(b.label, locale))}
        missions={missionOptions}
      />

      <div className="mt-5">
        {volunteers.length > 0 ? (
          <VolunteerList volunteers={volunteers} missions={missionOptions} missionId={mission?.id} />
        ) : facets.total === 0 ? (
          <EmptyState title={t.zeroTitle} body={t.zeroBody}>
            <ButtonLink href="/join">{t.zeroAction}</ButtonLink>
          </EmptyState>
        ) : (
          <EmptyState title={t.emptyTitle} body={t.emptyBody}>
            <ButtonLink href="/admin" variant="outline">
              {t.clear}
            </ButtonLink>
          </EmptyState>
        )}
      </div>

      {result.pages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-3">
          {filters.page > 1 && (
            <ButtonLink href={pageHref(filters.page - 1)} variant="outline">
              {text.common.previous}
            </ButtonLink>
          )}
          <span className="font-semibold text-ink-soft">{text.common.page(filters.page, result.pages)}</span>
          {filters.page < result.pages && (
            <ButtonLink href={pageHref(filters.page + 1)} variant="outline">
              {text.common.next}
            </ButtonLink>
          )}
        </nav>
      )}
    </>
  );
}
