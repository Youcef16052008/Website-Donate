import { BadgeCheck, Clock } from "lucide-react";
import { KhatimPattern, Logo } from "@/components/brand";
import { Ltr } from "@/components/ui/text";
import type { VolunteerStatus } from "@/db/schema";
import type { SiteText } from "@/i18n/site";
import { cn } from "@/lib/cn";
import { formatNumber, type Locale } from "@/lib/i18n";
import { qrPath } from "@/lib/qr";

type Props = {
  id: string;
  name: string;
  code: string;
  status: VolunteerStatus;
  hours: number;
  missions: number;
  since: number;
  locale: Locale;
  t: SiteText;
  className?: string;
};

/** The digital ID volunteers show at the entrance of a mission. */
export function MemberCard({ id, name, code, status, hours, missions, since, locale, t, className }: Props) {
  const active = status === "active";
  const qr = active ? qrPath(code) : null;

  return (
    <article
      className={cn("relative w-full max-w-88 overflow-hidden rounded-xl bg-ink p-5 text-white", className)}
    >
      <KhatimPattern id={`${id}-pattern`} className="text-white/7" />

      <div className="relative">
        <header className="flex items-center gap-3">
          <Logo className="size-11" />
          <div className="min-w-0 leading-tight">
            <p className="text-base/6 font-extrabold">{t.brand.association}</p>
            <p className="text-xs/5 text-white/75">{t.brand.club}</p>
          </div>
        </header>

        <div className="mt-6">
          <p className="text-2xl/9 font-extrabold">
            <bdi>{name}</bdi>
          </p>
          <p
            className={cn(
              "mt-1 inline-flex items-center gap-1.5 font-bold",
              active ? "text-[#4ade80]" : "text-white/75",
            )}
          >
            {active ? (
              <BadgeCheck aria-hidden className="size-5" />
            ) : (
              <Clock aria-hidden className="size-5" />
            )}
            {active ? t.member.active : status === "pending" ? t.member.pending : t.member.inactive}
          </p>
        </div>

        <div className="mt-5 rounded-lg bg-white p-4 text-ink">
          {qr ? (
            <svg
              role="img"
              aria-label={t.member.qrAlt}
              viewBox={`0 0 ${qr.size} ${qr.size}`}
              shapeRendering="crispEdges"
              className="mx-auto block w-full max-w-52"
            >
              <path d={qr.path} fill="currentColor" />
            </svg>
          ) : (
            <p className="px-2 py-8 text-center font-semibold text-ink-soft">
              {status === "pending" ? t.member.pendingQr : t.member.inactiveQr}
            </p>
          )}
          <p className="mt-3 text-center text-xl font-extrabold tracking-wide">
            <Ltr>{code}</Ltr>
          </p>
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
          {[
            [t.member.hoursLabel, formatNumber(hours, locale)],
            [t.member.missionsLabel, formatNumber(missions, locale)],
            [t.member.memberSince, String(since)],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs/5 text-white/75">{label}</dt>
              <dd className="text-xl/7 font-extrabold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}
