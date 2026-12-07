import { Form } from "react-router";

import { PowerSwitch, powerAlertsChoice } from "~/components/power-switch";
import { ProfileForm } from "~/components/profile-form";
import { ReminderSwitch } from "~/components/reminder-switch";
import { Credit, Icon, TopBar } from "~/components/ui";
import { requireProfile } from "~/lib/auth.server";
import { setPowerAlerts } from "~/lib/power.server";
import { initials } from "~/lib/profile";
import { saveProfile } from "~/lib/residents.server";
import type { Route } from "./+types/profile";

export const handle = { tab: "me" };
export const meta: Route.MetaFunction = () => [
  { title: "Профіль · єГуртожиток" },
];

export async function loader({ request, context }: Route.LoaderArgs) {
  const env = context.cloudflare.env;
  const r = await requireProfile(request, env);
  return {
    name: r.name,
    email: r.email,
    room: r.room,
    telegram: r.telegram,
    blocked: r.blocked,
    powerAlerts: r.powerAlerts,
    vapidKey: env.VAPID_PUBLIC_KEY ?? "",
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  const env = context.cloudflare.env;
  const resident = await requireProfile(request, env);
  const form = await request.formData();
  const power = powerAlertsChoice(form);
  if (power !== null) {
    await setPowerAlerts(env, resident.id, power);
    return null;
  }
  const result = await saveProfile(env, resident, form);
  return result.ok ? { saved: true as const } : { errors: result.errors };
}

export default function Profile({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const p = loaderData;
  return (
    <>
      <TopBar back="/me" title="Профіль" />
      <div className="me">
        <span className="me-av" aria-hidden="true">
          {initials(p.name)}
        </span>
        <div>
          <b>{p.name}</b>
          <span>{p.email}</span>
        </div>
      </div>
      <p className="me-note">Імʼя та пошта беруться з акаунта Політехніки.</p>
      {p.blocked && (
        <p className="error-note">
          Ваш акаунт заблоковано: записуватися зараз не можна.
        </p>
      )}

      <ProfileForm
        name={p.name}
        room={p.room}
        telegram={p.telegram}
        errors={
          actionData && "errors" in actionData ? actionData.errors : undefined
        }
        saved={!!actionData && "saved" in actionData}
        submitLabel="Зберегти"
      />

      <ReminderSwitch vapidKey={p.vapidKey} />
      <PowerSwitch on={p.powerAlerts} />

      <Form
        method="post"
        action="/logout"
        reloadDocument
        onSubmit={async (e) => {
          const form = e.currentTarget;
          if (form.dataset.done) return;
          e.preventDefault();
          // Cached pages go first and on their own: a failed push request
          // must not leave other residents' details on a shared phone.
          try {
            const reg = await navigator.serviceWorker?.getRegistration();
            reg?.active?.postMessage("logout");
            for (const key of await caches.keys()) await caches.delete(key);
          } catch {
            // The server's Clear-Site-Data header tries again.
          }
          try {
            const reg = await navigator.serviceWorker?.getRegistration();
            const sub = await reg?.pushManager.getSubscription();
            if (sub) {
              await fetch("/push", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  op: "unsubscribe",
                  endpoint: sub.endpoint,
                }),
                // A slow network must not keep the person signed in.
                signal: AbortSignal.timeout?.(4000),
              });
              await sub.unsubscribe();
            }
          } catch {
            // Logging out must never fail because of push.
          }
          form.dataset.done = "1";
          form.requestSubmit();
        }}
      >
        <button
          className="btn btn-ghost-danger block"
          type="submit"
          style={{ marginTop: 14 }}
        >
          <Icon name="logout" small />
          Вийти
        </button>
      </Form>
      <Credit>
        Кімнату й імʼя користувача в Telegram бачать лише ті, хто увійшов через
        пошту Політехніки.
      </Credit>
    </>
  );
}
