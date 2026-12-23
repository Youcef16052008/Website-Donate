"use client";

import { setMissionStatus } from "@/actions/missions";
import { Select } from "@/components/ui/form";
import type { MissionStatus } from "@/db/schema";
import { MISSION_STATUSES } from "./styles";
import { useAction } from "./use-action";
import { useAdminText } from "./use-admin-text";

/** Changes a mission's status in one step, straight from the list. */
export function MissionStatusSelect({ id, status, title }: { id: string; status: MissionStatus; title: string }) {
  const t = useAdminText().missions;
  const { pending, run } = useAction();
  return (
    <Select
      aria-label={`${t.statusLabel}: ${title}`}
      value={status}
      disabled={pending}
      onChange={(event) =>
        run(() => setMissionStatus(id, event.target.value as MissionStatus), { success: t.statusSaved })
      }
    >
      {MISSION_STATUSES.map((value) => (
        <option key={value} value={value}>
          {t.statuses[value]}
        </option>
      ))}
    </Select>
  );
}
