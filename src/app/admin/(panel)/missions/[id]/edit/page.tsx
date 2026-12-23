import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MissionForm } from "@/components/admin/mission-form";
import { BackLink } from "@/components/admin/page-parts";
import { requireAdmin } from "@/lib/auth";
import { toLocalInput } from "@/lib/dates";
import { getAdminText, getLocale } from "@/lib/locale";
import { isUuid } from "@/lib/options";
import { getMission } from "@/lib/queries/admin";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminText()).missions.editTitle };
}

export default async function EditMissionPage({ params }: PageProps<"/admin/missions/[id]/edit">) {
  await requireAdmin("missions");
  const { id } = await params;
  const [row, text, locale] = await Promise.all([isUuid(id) ? getMission(id) : null, getAdminText(), getLocale()]);
  if (!row) notFound();
  const { mission } = row;

  // English copied from the Arabic is shown as empty, the way it was entered.
  const english = (value: string, arabic: string) => (value === arabic ? "" : value);

  return (
    <>
      <BackLink href={`/admin/missions/${mission.id}`}>
        {locale === "ar" ? mission.titleAr : mission.titleEn}
      </BackLink>
      <h1 className="text-3xl font-extrabold">{text.missions.editTitle}</h1>
      <MissionForm
        id={mission.id}
        defaults={{
          titleAr: mission.titleAr,
          titleEn: english(mission.titleEn, mission.titleAr),
          descriptionAr: mission.descriptionAr,
          descriptionEn: english(mission.descriptionEn, mission.descriptionAr),
          pillar: mission.pillar,
          location: mission.location,
          startsAt: toLocalInput(mission.startsAt),
          endsAt: mission.endsAt ? toLocalInput(mission.endsAt) : "",
          spotsNeeded: String(mission.spotsNeeded),
          hoursValue: String(mission.hoursValue),
          status: mission.status,
          coverImageUrl: mission.coverImageUrl ?? "",
        }}
      />
    </>
  );
}
