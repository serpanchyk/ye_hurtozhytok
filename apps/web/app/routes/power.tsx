import { PowerDial } from "~/components/power-dial";
import { PowerSwitch, powerAlertsChoice } from "~/components/power-switch";
import { Credit, TopBar } from "~/components/ui";
import { requireProfile } from "~/lib/auth.server";
import {
  POWER_GROUP,
  inLabel,
  powerStatus,
  rangesLabel,
  totalOff,
} from "~/lib/power";
import { powerDays, setPowerAlerts } from "~/lib/power.server";
import { addDays, kyivNow } from "~/lib/time";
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

/** Львівобленерго's schedule for the dormitory's group: today on a big dial, tomorrow beside it. */
export default function Power({ loaderData }: Route.ComponentProps) {
  usePolling(60_000);
  const { now, days, alerts } = loaderData;
  const [today, tomorrow] = days;
  const status = powerStatus(
    today.asOf ? today.outages : null,
    tomorrow.outages,
    now.minute,
  );
  const todayOff = totalOff(today.outages);
  const tomorrowOff = totalOff(tomorrow.outages);

  return (
    <>
      <TopBar back="/services" />
      <div className="section-h" style={{ marginTop: 0 }}>
        <h2 className="title" style={{ margin: 0 }}>
          Світло
        </h2>
        <span className="muted">група {POWER_GROUP}</span>
      </div>

      <section
        className={`glass power-hero${status.off ? " is-off" : ""}`}
        aria-live="polite"
      >
        <PowerDial outages={today.outages} nowMin={now.minute}>
          <b className="dial-head">{status.head}</b>
          <span className="dial-line">{status.line}</span>
          {status.sub && <span className="dial-sub">{status.sub}</span>}
        </PowerDial>
        <p className="power-foot">
          {today.asOf
            ? todayOff
              ? `Сьогодні без світла ${inLabel(todayOff)} · станом на ${today.asOf}`
              : `Сьогодні відключень немає · станом на ${today.asOf}`
            : "Графік на сьогодні ще не оприлюднено"}
        </p>
      </section>

      <section className="glass power-next">
        <PowerDial outages={tomorrow.outages} nowMin={null} small />
        <div>
          <small>Завтра</small>
          {tomorrow.asOf ? (
            <>
              <b>
                {tomorrow.outages.length
                  ? rangesLabel(tomorrow.outages)
                  : "Без відключень"}
              </b>
              <span>
                {tomorrowOff ? `без світла ${inLabel(tomorrowOff)} · ` : ""}
                станом на {tomorrow.asOf}
              </span>
            </>
          ) : (
            <>
              <b>Графіка ще немає</b>
              <span>Львівобленерго зазвичай оприлюднює його ввечері.</span>
            </>
          )}
        </div>
      </section>

      <PowerSwitch on={alerts} />

      <Credit>
        Графік береться із сайту Львівобленерго й оновлюється кожні 10 хвилин;
        на запис у пральню він не впливає, але без світла пралки не працюють.
      </Credit>
    </>
  );
}
