import { PowerSwitch, powerAlertsChoice } from "~/components/power-switch";
import { Credit, Icon, TopBar } from "~/components/ui";
import { requireProfile } from "~/lib/auth.server";
import { durationLabel, fmtMin } from "~/lib/booking";
import { POWER_GROUP, powerAt } from "~/lib/power";
import { powerDays, setPowerAlerts } from "~/lib/power.server";
import { addDays, dayName, kyivNow } from "~/lib/time";
import { usePolling } from "~/lib/use-polling";
import type { Route } from "./+types/power";

export const handle = { tab: "services" };
export const meta: Route.MetaFunction = () => [
  { title: "Світло · єГуртожиток" },
];

export async function loader({ request, context }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const me = await requireProfile(request, env);
  const now = kyivNow();
  const days = await powerDays(env, [now.date, addDays(now.date, 1)]);
  return { now, days, alerts: me.powerAlerts };
}

export async function action({ request, context }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  const me = await requireProfile(request, env);
  const on = powerAlertsChoice(await request.formData());
  if (on !== null) await setPowerAlerts(env, me.id, on);
  return null;
}

/** Львівобленерго's schedule for the dormitory's group, today and tomorrow. */
export default function Power({ loaderData }: Route.ComponentProps) {
  usePolling(60_000);
  const { now, days, alerts } = loaderData;
  const [today] = days;
  const state = powerAt(today.outages, now.minute);
  const status = state.off
    ? { text: `Світла немає до ${fmtMin(state.until)}`, on: false }
    : state.next
      ? {
          text: `Світло є, вимкнуть о ${fmtMin(state.next.startMin)}`,
          on: true,
        }
      : today.asOf
        ? { text: "Світло є, сьогодні більше не вимикатимуть", on: true }
        : { text: "Графіка на сьогодні ще немає", on: null };

  return (
    <>
      <TopBar back="/services" />
      <div className="day-head">
        <div>
          <h2>Світло</h2>
          <span
            className={`state ${status.on === null ? "neutral" : status.on ? "free" : "busy"}`}
          >
            {status.text}
          </span>
        </div>
      </div>

      {days.map((d) => (
        <section key={d.date}>
          <div className="section-h">
            <h3>{dayName(d.date, now.date)}</h3>
            {d.asOf && <span className="muted">станом на {d.asOf}</span>}
          </div>
          {d.outages.length ? (
            <div className="glass" style={{ padding: "4px 0" }}>
              {d.outages.map((o) => {
                const over = d.date === now.date && o.endMin <= now.minute;
                const going =
                  d.date === now.date &&
                  o.startMin <= now.minute &&
                  now.minute < o.endMin;
                return (
                  <div
                    className="list-row"
                    key={o.startMin}
                    style={over ? { opacity: 0.5 } : undefined}
                  >
                    <span
                      className="who-av"
                      style={
                        going
                          ? {
                              background: "var(--off-soft)",
                              color: "var(--off)",
                            }
                          : undefined
                      }
                    >
                      <Icon name="bolt" small />
                    </span>
                    <span style={{ flex: 1 }}>
                      <b>
                        {fmtMin(o.startMin)}–{fmtMin(o.endMin)}
                      </b>
                      <span className="sub">
                        {going
                          ? "зараз"
                          : over
                            ? "минуло"
                            : `без світла ${durationLabel(o.endMin - o.startMin)}`}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="glass empty">
              {d.asOf ? (
                <>
                  <b>Відключень немає</b>
                  За графіком світло буде весь день.
                </>
              ) : (
                <>
                  <b>Графіка ще немає</b>
                  Львівобленерго зазвичай оприлюднює його напередодні ввечері.
                </>
              )}
            </div>
          )}
        </section>
      ))}

      <PowerSwitch on={alerts} />

      <Credit>
        Гуртожиток у групі {POWER_GROUP}. Графік береться із сайту
        Львівобленерго й оновлюється кожні 10 хвилин; на запис у пральню він не
        впливає, але без світла пралки не працюють.
      </Credit>
    </>
  );
}
