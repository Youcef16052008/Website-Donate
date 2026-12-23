import type { MetadataRoute } from "next";
import { getOpenMissions } from "@/lib/queries/public";
import { baseUrl } from "@/lib/request";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [base, missions] = await Promise.all([baseUrl(), getOpenMissions("ar")]);
  const page = (path: string): MetadataRoute.Sitemap[number] => ({
    url: `${base}${path}`,
    alternates: { languages: { ar: `${base}${path}?lang=ar`, en: `${base}${path}?lang=en` } },
  });
  return [
    page("/"),
    page("/missions"),
    page("/join"),
    page("/verify"),
    ...missions.map((mission) => page(`/missions/${mission.id}`)),
  ];
}
