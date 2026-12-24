"use client";

import { LoaderCircle, Megaphone, Search, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useSiteText } from "@/components/locale-provider";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import type { VolunteerStatus } from "@/db/schema";
import { cn } from "@/lib/cn";
import { AVAILABILITY, BLOOD_GROUPS, SKILLS } from "@/lib/options";
import { useAdminText } from "./use-admin-text";

export type FilterValues = Partial<
  Record<"q" | "status" | "skill" | "availability" | "commune" | "blood" | "contact" | "mission", string>
>;

type Props = {
  values: FilterValues;
  counts: Partial<Record<VolunteerStatus, number>>;
  total: number;
  communes: { value: string; label: string }[];
  missions: { id: string; label: string }[];
};

const STATUSES: VolunteerStatus[] = ["pending", "active", "inactive", "blacklisted"];
const NARROWING = ["skill", "availability", "commune", "blood", "contact"] as const;

/** Every choice lives in the address bar, so a filtered list can be bookmarked or sent to a colleague. */
export function DirectoryFilters({ values, counts, total, communes, missions }: Props) {
  const t = useAdminText().directory;
  const statusText = useAdminText().volunteerStatus;
  const all = useAdminText().common.all;
  const options = useSiteText().options;
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(values.q ?? "");
  const [expanded, setExpanded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const apply = (changes: FilterValues) => {
    clearTimeout(timer.current);
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...values, q: query, ...changes })) {
      if (value) next.set(key, value.trim());
    }
    const search = next.toString();
    startTransition(() => router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false }));
  };

  const search = (text: string) => {
    setQuery(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => apply({ q: text }), 250);
  };

  const active = NARROWING.filter((key) => values[key]).length;
  const selects = [
    { key: "skill", label: t.skill, options: SKILLS.map((value) => ({ value, label: options.skills[value] })) },
    {
      key: "availability",
      label: t.availability,
      options: AVAILABILITY.map((value) => ({ value, label: options.availability[value] })),
    },
    { key: "commune", label: t.commune, options: communes },
    {
      key: "contact",
      label: t.contact,
      options: (["never", "callback", "today"] as const).map((value) => ({ value, label: t.contactOptions[value] })),
    },
    {
      key: "blood",
      label: t.blood,
      options: BLOOD_GROUPS.filter((value) => value !== "Unknown").map((value) => ({
        value,
        label: `\u200e${value}\u200e`,
      })),
    },
  ] as const;

  return (
    <div className="space-y-4">
      <div className="items-center gap-x-5 rounded-xl border border-line bg-surface p-4 shadow-card lg:flex">
        <label htmlFor="calling-for" className="flex shrink-0 items-center gap-2 font-bold">
          <Megaphone aria-hidden className="size-5 text-brand-red" />
          {t.callingFor}
        </label>
        <div className="mt-2 grid grow items-center gap-x-5 gap-y-2 md:grid-cols-2 lg:mt-0 lg:grid-cols-[26rem_minmax(0,1fr)]">
          <Select
            id="calling-for"
            value={values.mission ?? ""}
            onChange={(event) => apply({ mission: event.target.value })}
          >
            <option value="">{t.noMission}</option>
            {missions.map((mission) => (
              <option key={mission.id} value={mission.id}>
                {mission.label}
              </option>
            ))}
          </Select>
          {values.mission && <p className="text-sm text-ink-soft">{t.missionHint}</p>}
        </div>
      </div>

      <div className="flex gap-2">
        <div className="relative grow">
          <Search
            aria-hidden
            className="pointer-events-none absolute inset-y-0 start-3.5 my-auto size-5 text-ink-soft"
          />
          <Input
            type="search"
            aria-label={t.searchLabel}
            placeholder={t.search}
            enterKeyHint="search"
            value={query}
            onChange={(event) => search(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && apply({ q: query })}
            className="bg-surface! ps-11 pe-11 [&::-webkit-search-cancel-button]:hidden"
          />
          <span className="absolute inset-y-0 end-1 grid w-10 place-items-center">
            {pending ? (
              <LoaderCircle aria-hidden className="size-5 animate-spin text-ink-soft" />
            ) : (
              query && (
                <button
                  type="button"
                  aria-label={t.clear}
                  onClick={() => {
                    setQuery("");
                    apply({ q: "" });
                  }}
                  className="grid size-10 place-items-center rounded-lg text-ink-soft hover:text-ink"
                >
                  <X aria-hidden className="size-5" />
                </button>
              )
            )}
          </span>
        </div>
        <Button
          variant="outline"
          aria-expanded={expanded}
          aria-controls="more-filters"
          onClick={() => setExpanded((open) => !open)}
          className="h-12 lg:hidden"
        >
          <SlidersHorizontal aria-hidden className="size-5" />
          <span className="sr-only sm:not-sr-only">{t.filters}</span>
          {active > 0 && (
            <span className="grid size-6 place-items-center rounded-full bg-obsidian text-sm text-white">{active}</span>
          )}
        </Button>
      </div>

      <div
        role="group"
        aria-label={t.statusLabel}
        className="scroll-row -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        <div className="flex w-max gap-2 py-0.5">
          {[
            { value: "", label: all, count: total },
            ...STATUSES.filter((status) => counts[status] || values.status === status).map((status) => ({
              value: status,
              label: statusText[status],
              count: counts[status] ?? 0,
            })),
          ].map((chip) => {
            const selected = (values.status ?? "") === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                aria-pressed={selected}
                onClick={() => apply({ status: chip.value })}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 font-bold transition-colors",
                  selected
                    ? "border-obsidian bg-obsidian text-white"
                    : "border-[#cbd5e1] bg-surface text-ink hover:border-ink-soft",
                )}
              >
                {chip.label}
                <span className={cn("text-sm tabular-nums", selected ? "text-white/75" : "text-ink-soft")}>
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        id="more-filters"
        className={cn(
          "grid-cols-2 gap-3 md:grid-cols-3 lg:grid lg:grid-cols-5",
          expanded ? "grid" : "hidden",
        )}
      >
        {selects.map((select) => (
          <div key={select.key}>
            <label htmlFor={`filter-${select.key}`} className="mb-1 block text-sm font-semibold text-ink-soft">
              {select.label}
            </label>
            <Select
              id={`filter-${select.key}`}
              value={values[select.key] ?? ""}
              onChange={(event) => apply({ [select.key]: event.target.value })}
            >
              <option value="">{t.any}</option>
              {select.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        ))}
      </div>

      {active > 0 && (
        <Button
          variant="ghost"
          onClick={() => apply({ skill: "", availability: "", commune: "", blood: "", contact: "" })}
          className="-my-2"
        >
          <X aria-hidden className="size-4.5" />
          {t.clear}
        </Button>
      )}
    </div>
  );
}
