import type { AdminText } from "@/i18n/admin";
import { formatDay, formatTime } from "./dates";
import { fill, type Locale } from "./i18n";
import { whatsappUrl } from "./phone";

type Recipient = {
  fullName: string;
  phone: string;
  memberCode: string;
  /** Shareable card token for the one-tap /card/[token] link. Optional for old callers. */
  cardToken?: string;
  hasWhatsapp: boolean;
  status: "pending" | "active" | "inactive" | "blacklisted";
};

type Context = {
  t: AdminText;
  locale: Locale;
  /** The club member writing, introduced by name in the message. */
  sender: string;
  baseUrl: string;
  mission?: { id: string; titleAr: string; titleEn: string; startsAt: Date; location: string };
};

/**
 * Link that opens WhatsApp (or SMS for people without it) with the right
 * message written: an invitation when calling for a mission, otherwise a
 * greeting that fits where they are in their membership.
 */
export function messageUrl(recipient: Recipient, { t, locale, sender, baseUrl, mission }: Context): string {
  const template = mission
    ? t.messages.mission
    : recipient.status === "active"
      ? t.messages.active
      : recipient.status === "pending"
        ? t.messages.pending
        : t.messages.inactive;

  const text = fill(template, {
    name: recipient.fullName,
    admin: sender,
    code: recipient.memberCode,
    url: baseUrl,
    cardUrl: recipient.cardToken ? `${baseUrl}/card/${recipient.cardToken}` : `${baseUrl}/member`,
    ...(mission && {
      mission: locale === "ar" ? mission.titleAr : mission.titleEn,
      date: formatDay(mission.startsAt, locale),
      time: formatTime(mission.startsAt),
      location: mission.location,
      id: mission.id,
    }),
  });

  return recipient.hasWhatsapp
    ? whatsappUrl(recipient.phone, text)
    : `sms:${recipient.phone}?&body=${encodeURIComponent(text)}`;
}
