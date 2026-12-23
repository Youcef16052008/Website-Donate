import type { Metadata } from "next";
import { MissionForm } from "@/components/admin/mission-form";
import { BackLink } from "@/components/admin/page-parts";
import { requireAdmin } from "@/lib/auth";
import { startOfToday, toLocalInput } from "@/lib/dates";
import { getAdminText } from "@/lib/locale";
import { STOCK_COVERS } from "@/lib/options";

const HOUR = 60 * 60 * 1000;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminText()).missions.newTitle };
}

export default async function NewMissionPage() {
  await requireAdmin("missions");
  const t = (await getAdminText()).missions;
  // A week from today at nine in the morning is a sensible starting point to adjust.
  const start = new Date(startOfToday().getTime() + (7 * 24 + 9) * HOUR);

  return (
    <>
      <BackLink href="/admin/missions">{t.back}</BackLink>
      <h1 className="text-3xl font-extrabold">{t.newTitle}</h1>
      <MissionForm
        id={null}
        defaults={{
          titleAr: "",
          titleEn: "",
          descriptionAr: "",
          descriptionEn: "",
          pillar: "volunteering",
          location: "",
          startsAt: toLocalInput(start),
          endsAt: toLocalInput(new Date(start.getTime() + 4 * HOUR)),
          spotsNeeded: "20",
          hoursValue: "4",
          status: "open",
          coverImageUrl: STOCK_COVERS[2],
        }}
      />
    </>
  );
}
