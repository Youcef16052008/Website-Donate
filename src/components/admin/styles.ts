import {
  AlarmClock,
  CircleCheck,
  CircleX,
  MessageCircle,
  MessageSquareText,
  Phone,
  PhoneMissed,
  PhoneOff,
  type LucideIcon,
} from "lucide-react";
import type { Tone } from "@/components/ui/badge";
import type {
  AttendanceStatus,
  CallOutcome,
  ContactChannel,
  MissionStatus,
  VolunteerStatus,
} from "@/db/schema";

/** Red marks what needs an answer, green what is settled. Everything else stays neutral. */
export const volunteerTone: Record<VolunteerStatus, Tone> = {
  pending: "red",
  active: "green",
  inactive: "neutral",
  blacklisted: "ink",
};

export const MISSION_STATUSES: MissionStatus[] = ["draft", "open", "full", "completed", "cancelled"];

export const missionTone: Record<MissionStatus, Tone> = {
  draft: "neutral",
  open: "green",
  full: "ink",
  completed: "neutral",
  cancelled: "neutral",
};

export const attendanceTone: Record<AttendanceStatus, Tone> = {
  applied: "red",
  confirmed: "green",
  attended: "green",
  no_show: "neutral",
};

export const outcomeStyle: Record<CallOutcome, { icon: LucideIcon; color: string }> = {
  confirmed: { icon: CircleCheck, color: "text-brand-green" },
  no_answer: { icon: PhoneMissed, color: "text-ink-soft" },
  busy_call_later: { icon: AlarmClock, color: "text-ink-soft" },
  declined: { icon: CircleX, color: "text-ink-soft" },
  wrong_number: { icon: PhoneOff, color: "text-brand-red" },
};

export const channelIcon: Record<ContactChannel, LucideIcon> = {
  phone_call: Phone,
  whatsapp: MessageCircle,
  sms: MessageSquareText,
};
