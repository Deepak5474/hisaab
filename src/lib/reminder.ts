import { getTodayKey, pad2 } from "@/lib/format";
import { AppLanguage } from "@/types/hisaab";

export function buildDailyReminderIcs(
  reminderTime: string,
  language: AppLanguage
): string {
  const [hhStr, mmStr] = reminderTime.split(":");
  const hh = pad2(Math.min(23, Math.max(0, Number(hhStr) || 19)));
  const mm = pad2(Math.min(59, Math.max(0, Number(mmStr) || 0)));

  const todayCompact = getTodayKey().replace(/-/g, "");
  const dtStart = `${todayCompact}T${hh}${mm}00`;
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const summary =
    language === "hindi" ? "आज की हाज़िरी लगाओ" : "Aaj ki haziri lagao";
  const description =
    language === "hindi"
      ? "Hisaab ऐप खोलकर सभी स्टाफ की आज की हाज़िरी लगाएं।"
      : "Hisaab app kholkar sabhi staff ki aaj ki attendance lagayein.";

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Hisaab//Attendance Daily Reminder//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:hisaab-daily-reminder-${hh}${mm}@hisaab.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dtStart}`,
    "DURATION:PT15M",
    "RRULE:FREQ=DAILY",
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT0M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${summary}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
