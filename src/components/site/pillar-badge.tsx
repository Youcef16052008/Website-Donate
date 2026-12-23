import { HeartHandshake, Landmark, Sprout, type LucideIcon } from "lucide-react";
import { Badge, type Tone } from "@/components/ui/badge";
import type { MissionPillar } from "@/db/schema";

export const PILLARS: MissionPillar[] = ["volunteering", "citizenship", "civil_society"];

export const pillarStyle: Record<MissionPillar, { tone: Tone; icon: LucideIcon }> = {
  volunteering: { tone: "red", icon: HeartHandshake },
  citizenship: { tone: "green", icon: Sprout },
  civil_society: { tone: "neutral", icon: Landmark },
};

export function isPillar(value: unknown): value is MissionPillar {
  return PILLARS.includes(value as MissionPillar);
}

export function PillarBadge({ pillar, label }: { pillar: MissionPillar; label: string }) {
  const { tone, icon } = pillarStyle[pillar];
  return (
    <Badge tone={tone} icon={icon}>
      {label}
    </Badge>
  );
}
