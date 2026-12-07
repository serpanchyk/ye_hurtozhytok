import { CLOSE_MIN, OPEN_MIN, fmtMin, type Slot } from "./booking";
import { addDays, dateLong, kyivMinuteToUtc } from "./time";

/**
 * Power cuts of the dormitory from Львівобленерго's hourly schedule
 * (poweron.loe.lviv.ua). The dormitory is in group 1.1.
 */
export const POWER_GROUP = "1.1";
/** The push before each cut. */
export const WARN_BEFORE_MIN = 30;
/** The day's cuts in one push, at 07:00 Kyiv time. */
export const MORNING_MIN = 7 * 60;

export type DaySchedule = {
  date: string;
  /** "18:40, 7 грудня": when Львівобленерго last changed the schedule. */
  asOf: string;
  outages: Slot[];
};

const toMin = (h: string, m: string) => Number(h) * 60 + Number(m);

/**
 * Reads one day of the schedule from the item's HTML:
 *
 *   Графік погодинних відключень на 07.12.2026
 *   Інформація станом на 18:40 07.12.2026
 *   Група 1.1. Електроенергії немає з 12:00 до 16:00, з 20:00 до 24:00.
 *
 * Null when the text is not understood, so a changed format never wipes a
 * known schedule or invents one.
 */
export function parseSchedule(
  html: string,
  group: string = POWER_GROUP,
): DaySchedule | null {
  const text = html
    .replace(/<[^>]*>/g, "\n")
    .replace(/&nbsp;| /g, " ")
    .replace(/[ \t]+/g, " ");
  const day = /відключень на (\d{2})\.(\d{2})\.(\d{4})/.exec(text);
  if (!day) return null;
  const date = `${day[3]}-${day[2]}-${day[1]}`;
  const at = /станом на (\d{2}):(\d{2}) (\d{2})\.(\d{2})\.(\d{4})/.exec(text);
  const asOf = at
    ? `${at[1]}:${at[2]}, ${dateLong(`${at[5]}-${at[4]}-${at[3]}`)}`
    : "";

  const escaped = group.replace(/\./g, "\\.");
  const line = new RegExp(`Група ${escaped}\\.? ([^\\n]*)`).exec(text);
  if (!line) {
    // A day without cuts may come without any groups at all.
    return !/Група \d/.test(text) && /не (план|прогноз)/i.test(text)
      ? { date, asOf, outages: [] }
      : null;
  }
  const found: Slot[] = [];
  for (const m of line[1].matchAll(
    /з (\d{1,2}):(\d{2}) до (\d{1,2}):(\d{2})/g,
  )) {
    const startMin = toMin(m[1], m[2]);
    const endMin = toMin(m[3], m[4]);
    if (startMin >= endMin || endMin > 24 * 60) return null;
    found.push({ startMin, endMin });
  }
  // «Електроенергія є» has no times; «немає» without times is not understood.
  if (found.length === 0 && /немає/.test(line[1])) return null;
  return { date, asOf, outages: mergeSlots(found) };
}

/** Sorted, with touching and overlapping cuts joined into one. */
export function mergeSlots(slots: readonly Slot[]): Slot[] {
  const out: Slot[] = [];
  for (const s of [...slots].sort((a, b) => a.startMin - b.startMin)) {
    const last = out.at(-1);
    if (last && s.startMin <= last.endMin)
      last.endMin = Math.max(last.endMin, s.endMin);
    else out.push({ ...s });
  }
  return out;
}

/** "12:00–16:00, 20:00–24:00" */
export function rangesLabel(slots: readonly Slot[]): string {
  return slots
    .map((s) => `${fmtMin(s.startMin)}–${fmtMin(s.endMin)}`)
    .join(", ");
}

/** The part of each cut inside laundry hours (06:00–24:00), for the laundry's scales. */
export function clipToHours(slots: readonly Slot[]): Slot[] {
  return slots
    .map((s) => ({
      startMin: Math.max(OPEN_MIN, s.startMin),
      endMin: Math.min(CLOSE_MIN, s.endMin),
    }))
    .filter((s) => s.startMin < s.endMin);
}

/** The cuts that fall on [start, end), for example a booking. */
export function overlapping<T extends Slot>(
  slot: Slot,
  outages: readonly T[],
): T[] {
  return outages.filter(
    (o) => o.startMin < slot.endMin && o.endMin > slot.startMin,
  );
}

/** Is the power off at `minute`, and until when; otherwise the next cut today. */
export function powerAt(outages: readonly Slot[], minute: number) {
  const now = outages.find((o) => o.startMin <= minute && minute < o.endMin);
  if (now) return { off: true as const, until: now.endMin };
  const next = outages.find((o) => o.startMin > minute);
  return { off: false as const, next: next ?? null };
}

/** 25 → "25 хв", 80 → "1 год 20 хв", 120 → "2 год". */
export function inLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} хв`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} год ${m} хв` : `${h} год`;
}

/** Minutes without power over the day. */
export function totalOff(slots: readonly Slot[]): number {
  return slots.reduce((sum, s) => sum + s.endMin - s.startMin, 0);
}

export type PowerStatus = {
  /** null while today's schedule is not known. */
  off: boolean | null;
  head: string;
  line: string;
  sub: string;
};

/**
 * What the dial says in its centre: whether the power is on now and how long
 * until that changes. A cut until 24:00 that goes on from 00:00 counts as one.
 */
export function powerStatus(
  today: readonly Slot[] | null,
  tomorrow: readonly Slot[],
  minute: number,
): PowerStatus {
  if (!today)
    return {
      off: null,
      head: "Графіка ще немає",
      line: "Львівобленерго ще не оприлюднило",
      sub: "",
    };
  const state = powerAt(today, minute);
  if (state.off) {
    const carries = state.until === 24 * 60 && tomorrow[0]?.startMin === 0;
    const until = carries ? 24 * 60 + tomorrow[0].endMin : state.until;
    return {
      off: true,
      head: "Світла немає",
      line: `ще ${inLabel(until - minute)}`,
      sub: carries
        ? `увімкнуть завтра о ${fmtMin(tomorrow[0].endMin)}`
        : `увімкнуть о ${fmtMin(until)}`,
    };
  }
  if (state.next)
    return {
      off: false,
      head: "Світло є",
      line: `ще ${inLabel(state.next.startMin - minute)}`,
      sub: `вимкнуть о ${fmtMin(state.next.startMin)}, до ${fmtMin(state.next.endMin)}`,
    };
  return {
    off: false,
    head: "Світло є",
    line: "до кінця дня",
    sub: tomorrow.length
      ? `завтра вимкнуть о ${fmtMin(tomorrow[0].startMin)}`
      : "",
  };
}

type Row = Slot & { id: number; date: string; warnedAt: number | null };

/**
 * Cuts whose warning is due now: within 30 minutes of the start and not yet
 * warned about. A cut at 00:00 that only goes on from 24:00 the day before is
 * no news.
 */
export function warningsDue<T extends Row>(
  rows: readonly T[],
  now: number,
): T[] {
  return rows.filter((r) => {
    if (r.warnedAt !== null) return false;
    const start = kyivMinuteToUtc(r.date, r.startMin);
    if (now < start - WARN_BEFORE_MIN * 60_000 || now >= start) return false;
    const before = addDays(r.date, -1);
    return !(
      r.startMin === 0 &&
      rows.some((p) => p.date === before && p.endMin === 24 * 60)
    );
  });
}

export function warningMessage(o: Slot) {
  return {
    title: `Світло вимкнуть о ${fmtMin(o.startMin)}`,
    body: `За графіком Львівобленерго світла не буде з ${fmtMin(o.startMin)} до ${fmtMin(o.endMin)}.`,
    url: "/power",
  };
}

/** The day's cuts that have not ended by `minute`, or null when there are none. */
export function morningMessage(outages: readonly Slot[], minute: number) {
  const left = outages.filter((o) => o.endMin > minute);
  if (left.length === 0) return null;
  return {
    title: "Відключення світла сьогодні",
    body: `${rangesLabel(left)}. Нагадаємо за ${WARN_BEFORE_MIN} хвилин до кожного.`,
    url: "/power",
  };
}

export function bookingClashMessage(b: {
  id: number;
  date: string;
  startMin: number;
  endMin: number;
  machineName: string;
  cuts: readonly Slot[];
}) {
  return {
    title: "Під час вашого прання не буде світла",
    body: `${b.machineName}, ${dateLong(b.date)}, ${fmtMin(b.startMin)}–${fmtMin(b.endMin)}. Світла не буде: ${rangesLabel(b.cuts)}. Запис можна перенести.`,
    url: `/bookings/${b.id}`,
  };
}
