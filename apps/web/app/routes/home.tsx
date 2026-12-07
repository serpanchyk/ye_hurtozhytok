import { Link } from "react-router";

import { AnnouncementRow, ImportantCard } from "~/components/announcement";
import { Credit, Icon, LinkRow, TopBar } from "~/components/ui";
import { agoLabel, feedSections } from "~/lib/announcements";
import { listPublished } from "~/lib/announcements.server";
import { requireProfile } from "~/lib/auth.server";
import {
  canProposeAnnouncement,
  canPublishAnnouncements,
} from "~/lib/permissions";
import { fmtMin } from "~/lib/booking";
import { powerAt, rangesLabel } from "~/lib/power";
import { outagesOn } from "~/lib/power.server";
import { vocative } from "~/lib/profile";
import { kyivDateKey, kyivNow } from "~/lib/time";
import { usePolling } from "~/lib/use-polling";
import type { Route } from "./+types/home";

export const handle = { tab: "home" };
export const meta: Route.MetaFunction = () => [{ title: "єГуртожиток" }];

export async function loader({ request, context }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const me = await requireProfile(request, env);
  const nowMs = Date.now();
  const now = kyivNow(nowMs);
  const today = now.date;
  const [list, outages] = await Promise.all([
    listPublished(env),
    outagesOn(env, today),
  ]);
  const s = feedSections(list, today, nowMs);
  const ago = (ms: number | null) =>
    ms ? agoLabel(kyivDateKey(ms), today) : "";
  return {
    firstName: me.firstName ?? me.name.split(" ")[0],
    today,
    canPropose: canProposeAnnouncement(me),
    publishes: canPublishAnnouncements(me),
    important: s.important,
    upcoming: s.upcoming,
    fresh: s.fresh.map((a) => ({ ...a, ago: ago(a.publishedAt) })),
    more: s.history.length,
    power: powerLine(outages, now.minute),
  };
}

/** A line about today's power cuts still ahead, or null when there are none. */
function powerLine(
  outages: Awaited<ReturnType<typeof outagesOn>>,
  minute: number,
) {
  const state = powerAt(outages, minute);
  if (state.off)
    return { title: `Світла немає до ${fmtMin(state.until)}`, off: true };
  const left = outages.filter((o) => o.startMin > minute);
  return left.length
    ? { title: `Без світла ${rangesLabel(left)}`, off: false }
    : null;
}

export default function Home({ loaderData }: Route.ComponentProps) {
  usePolling(60_000);
  const p = loaderData;
  const first = vocative(p.firstName);
  const empty = p.important.length + p.upcoming.length + p.fresh.length === 0;
  return (
    <>
      <TopBar />
      <h2 className="title" style={{ marginBottom: 16 }}>
        {first ? `Привіт, ${first}` : "Привіт!"}
      </h2>

      {p.power && (
        <div className="glass" style={{ padding: "4px 0", marginBottom: 14 }}>
          <LinkRow
            to="/power"
            icon="bolt"
            title={p.power.title}
            sub={
              p.power.off ? "Графік Львівобленерго" : "Сьогодні за графіком"
            }
          />
        </div>
      )}

      <div className="ann-feed">
        {p.important.map((a) => (
          <ImportantCard a={a} today={p.today} key={a.id} />
        ))}

        {p.upcoming.length > 0 && (
          <section>
            <div className="section-h">
              <h3>Найближчі події</h3>
            </div>
            <div className="ann-list">
              {p.upcoming.map((a) => (
                <AnnouncementRow a={a} key={a.id} />
              ))}
            </div>
          </section>
        )}

        {p.fresh.length > 0 && (
          <section>
            <div className="section-h">
              <h3>Нове</h3>
            </div>
            <div className="ann-list">
              {p.fresh.map((a) => (
                <AnnouncementRow a={a} sub={a.ago} key={a.id} />
              ))}
            </div>
          </section>
        )}

        {empty && (
          <div className="glass empty">
            <b>Оголошень поки немає</b>
            Тут будуть збори, відключення води, прибирання й новини гуртожитку.
          </div>
        )}
      </div>

      <div className="home-actions">
        {/* Those who publish post from the work pages; residents propose here. */}
        {p.canPropose && !p.publishes && (
          <Link
            viewTransition
            className="btn btn-soft block"
            to="/announcements/new"
          >
            <Icon name="plus" />
            Запропонувати оголошення
          </Link>
        )}
        <Link viewTransition className="history" to="/announcements">
          Усі оголошення
          {p.more > 0 && <small>ще {p.more} в історії</small>}
          <Icon name="chev" small />
        </Link>
      </div>
      <Credit />
    </>
  );
}
