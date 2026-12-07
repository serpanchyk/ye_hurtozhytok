import { and, asc, eq, inArray, isNull, lt } from "drizzle-orm";

import type { Slot } from "./booking";
import { activity, getDb } from "./db";
import { bookings, machines, outages, residents, settings } from "./db/schema";
import {
  MORNING_MIN,
  bookingClashMessage,
  morningMessage,
  overlapping,
  parseSchedule,
  warningMessage,
  warningsDue,
  type DaySchedule,
} from "./power";
import { enqueueFor, enqueuePowerAlert, pushEnabled } from "./push.server";
import { claimSetting, getSetting, setSetting } from "./settings.server";
import { addDays, kyivNow } from "./time";

/**
 * Львівобленерго's schedule for today and for tomorrow, each a small JSON
 * item with the text in `rawHtml` (the whole menu with its archive is
 * megabytes). Today's comes first: when tomorrow's is not out yet, that item
 * still holds an older copy of today.
 */
const SOURCES = [
  "https://api.loe.lviv.ua/api/menu_items/238",
  "https://api.loe.lviv.ua/api/menu_items/256",
];
/** { "2026-12-08": "21:14, 7 грудня" }: when each day's schedule was last changed. */
const SETTING_AS_OF = "power.asOf";
/** The last day whose morning push went out. */
const SETTING_MORNING = "power.morning";
/** Past cuts are kept this long, then dropped. */
const KEEP_DAYS = 7;

async function fetchDay(url: string): Promise<DaySchedule | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/ld+json" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("power: source answered", res.status, url);
      return null;
    }
    const item = (await res.json()) as { rawHtml?: string | null };
    const day = item.rawHtml ? parseSchedule(item.rawHtml) : null;
    if (!day) console.error("power: schedule not understood", url);
    return day;
  } catch (error) {
    console.error("power: source failed", url, error);
    return null;
  }
}

/**
 * Runs every 10 minutes on its own cron trigger: brings the schedule up to
 * date and tells people whose booking falls on a cut that is new.
 */
export async function refreshPower(env: Env, scheduledTime: number) {
  const now = kyivNow(scheduledTime);
  const days: DaySchedule[] = [];
  for (const day of await Promise.all(SOURCES.map(fetchDay)))
    if (
      day &&
      (day.date === now.date || day.date === addDays(now.date, 1)) &&
      !days.some((d) => d.date === day.date)
    )
      days.push(day);

  const asOf =
    (await getSetting<Record<string, string>>(env, SETTING_AS_OF)) ?? {};
  const fresh: (Slot & { date: string })[] = [];
  for (const day of days) {
    fresh.push(...(await saveDay(env, day)));
    asOf[day.date] = day.asOf;
  }
  const from = addDays(now.date, -1);
  for (const date of Object.keys(asOf)) if (date < from) delete asOf[date];
  await setSetting(env, SETTING_AS_OF, asOf);
  await getDb(env)
    .delete(outages)
    .where(lt(outages.date, addDays(now.date, -KEEP_DAYS)));

  if (fresh.length && pushEnabled(env)) await warnBookings(env, fresh, now);
}

/** Makes the day's rows match the schedule; returns the cuts that are new. */
async function saveDay(env: Env, day: DaySchedule) {
  const db = getDb(env);
  const key = (s: Slot) => `${s.startMin}-${s.endMin}`;
  const existing = await db
    .select()
    .from(outages)
    .where(eq(outages.date, day.date))
    .all();
  const wanted = new Set(day.outages.map(key));
  const have = new Set(existing.map(key));
  const gone = existing.filter((r) => !wanted.has(key(r))).map((r) => r.id);
  if (gone.length) await db.delete(outages).where(inArray(outages.id, gone));
  const added = day.outages.filter((s) => !have.has(key(s)));
  if (added.length === 0) return [];
  // Only rows this run really inserted come back, so two runs never warn twice.
  return db
    .insert(outages)
    .values(added.map((s) => ({ ...s, date: day.date, createdAt: Date.now() })))
    .onConflictDoNothing()
    .returning({
      date: outages.date,
      startMin: outages.startMin,
      endMin: outages.endMin,
    });
}

/** A push to each person whose booking, not yet over, falls on a new cut. */
async function warnBookings(
  env: Env,
  cuts: (Slot & { date: string })[],
  now: { date: string; minute: number },
) {
  const dates = [...new Set(cuts.map((c) => c.date))];
  const list = await getDb(env)
    .select({
      id: bookings.id,
      residentId: bookings.residentId,
      date: bookings.date,
      startMin: bookings.startMin,
      endMin: bookings.endMin,
      machineName: machines.name,
    })
    .from(bookings)
    .innerJoin(machines, eq(machines.id, bookings.machineId))
    .where(and(inArray(bookings.date, dates), eq(bookings.status, "active")))
    .all();
  for (const b of list) {
    if (b.date === now.date && b.endMin <= now.minute) continue;
    const hit = overlapping(
      b,
      cuts.filter((c) => c.date === b.date),
    );
    if (hit.length === 0) continue;
    try {
      await enqueueFor(
        env,
        b.residentId,
        bookingClashMessage({ ...b, cuts: hit }),
      );
    } catch (error) {
      console.error("power: booking push failed", b.id, error);
    }
  }
}

/**
 * Runs every minute before the queue is sent: the morning push with the
 * day's cuts, and a push 30 minutes before each cut.
 */
export async function sendPowerAlerts(env: Env, scheduledTime: number) {
  const now = kyivNow(scheduledTime);
  const tomorrow = addDays(now.date, 1);
  const db = getDb(env);
  const rows = await db
    .select()
    .from(outages)
    .where(inArray(outages.date, [now.date, tomorrow]))
    .orderBy(asc(outages.date), asc(outages.startMin))
    .all();
  if (rows.length === 0) return;

  const due = warningsDue(rows, scheduledTime);
  if (due.length) {
    // Claim first: only rows this run marks are sent.
    const claimed = await db
      .update(outages)
      .set({ warnedAt: scheduledTime })
      .where(
        and(
          inArray(
            outages.id,
            due.map((r) => r.id),
          ),
          isNull(outages.warnedAt),
        ),
      )
      .returning({ id: outages.id });
    const mine = new Set(claimed.map((c) => c.id));
    for (const r of due.filter((d) => mine.has(d.id)))
      await enqueuePowerAlert(env, warningMessage(r));
  }

  if (now.minute < MORNING_MIN) return;
  const message = morningMessage(
    rows.filter((r) => r.date === now.date),
    now.minute,
  );
  if (!message) return;
  // The row has to exist before it can be claimed.
  await db
    .insert(settings)
    .values({ key: SETTING_MORNING, value: '""', updatedAt: Date.now() })
    .onConflictDoNothing();
  const last = (await getSetting<string>(env, SETTING_MORNING)) ?? "";
  if (last === now.date) return;
  if (await claimSetting(env, SETTING_MORNING, last, now.date))
    await enqueuePowerAlert(env, message);
}

export type PowerDay = { date: string; asOf: string | null; outages: Slot[] };

/** The known cuts on each date, in order; a date with no schedule yet has `asOf` null. */
export async function powerDays(
  env: Env,
  dates: string[],
): Promise<PowerDay[]> {
  const [rows, asOf] = await Promise.all([
    getDb(env)
      .select({
        date: outages.date,
        startMin: outages.startMin,
        endMin: outages.endMin,
      })
      .from(outages)
      .where(inArray(outages.date, dates))
      .orderBy(asc(outages.startMin))
      .all(),
    getSetting<Record<string, string>>(env, SETTING_AS_OF),
  ]);
  return dates.map((date) => ({
    date,
    asOf: asOf?.[date] ?? null,
    outages: rows
      .filter((r) => r.date === date)
      .map(({ startMin, endMin }) => ({ startMin, endMin })),
  }));
}

/** The known cuts on one date. */
export async function outagesOn(env: Env, date: string): Promise<Slot[]> {
  return (await powerDays(env, [date]))[0].outages;
}

export async function setPowerAlerts(
  env: Env,
  residentId: number,
  on: boolean,
) {
  const db = getDb(env);
  await db
    .update(residents)
    .set({ powerAlerts: on, updatedAt: Date.now() })
    .where(eq(residents.id, residentId));
  await activity(db, {
    actorId: residentId,
    action: "resident.power_alerts",
    entity: "resident",
    entityId: residentId,
    details: { on },
  });
}
