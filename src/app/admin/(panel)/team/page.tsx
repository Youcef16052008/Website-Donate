import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Panel } from "@/components/admin/page-parts";
import { AddMember, ChangeName, ChangePassword, SampleDataPanel, TeamList } from "@/components/admin/team-panels";
import { getAdmin } from "@/lib/auth";
import { getAdminText } from "@/lib/locale";
import { can } from "@/lib/permissions";
import { hasSampleData, listTeam } from "@/lib/queries/admin";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminText()).team.title };
}

/** Everyone can change their own name and password here. Managing people is for the president. */
export default async function TeamPage() {
  const [admin, text] = await Promise.all([getAdmin(), getAdminText()]);
  if (!admin) redirect("/admin/login");
  const t = text.team;
  const manages = can(admin.role, "team");
  const [members, sample] = manages ? await Promise.all([listTeam(), hasSampleData()]) : [[], false];

  return (
    <>
      <h1 className="mb-5 text-3xl font-extrabold">{t.title}</h1>
      <div className="grid gap-5 lg:grid-cols-[1fr_24rem] lg:items-start">
        {manages && (
          <div className="space-y-5">
            {sample && <SampleDataPanel />}
            <Panel title={t.members}>
              <TeamList members={members} currentId={admin.id} />
            </Panel>
            <Panel title={t.add}>
              <AddMember />
            </Panel>
          </div>
        )}
        <Panel title={t.account} className={manages ? undefined : "lg:col-span-2 lg:max-w-lg"}>
          <ChangeName name={admin.fullName} />
          <ChangePassword />
        </Panel>
      </div>
    </>
  );
}
