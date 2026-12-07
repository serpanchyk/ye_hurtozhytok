import { useFetcher } from "react-router";

import { WARN_BEFORE_MIN } from "~/lib/power";

/**
 * Pushes about power cuts, on until the person turns them off. A plain form
 * that the page's action takes (`intent=power-alerts`); with JavaScript the
 * switch moves at once and the page stays where it is.
 */
export function PowerSwitch({ on }: { on: boolean }) {
  const fetcher = useFetcher();
  const pending = fetcher.formData?.get("power");
  const value = pending ? pending === "on" : on;
  return (
    <fetcher.Form method="post" className="glass notify">
      <input type="hidden" name="intent" value="power-alerts" />
      <span className="notify-ico">
        <svg className="ico" aria-hidden="true">
          <use href="#i-bolt" />
        </svg>
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <b>Відключення світла</b>
          <button
            className="switch"
            type="submit"
            role="switch"
            aria-checked={value}
            aria-label="Сповіщати про відключення світла"
            name="power"
            value={value ? "off" : "on"}
          />
        </div>
        <p>
          Уранці — графік на день, за {WARN_BEFORE_MIN} хвилин — перед кожним
          відключенням. Приходять на пристрої, де сповіщення ввімкнені.
        </p>
      </div>
    </fetcher.Form>
  );
}

/** For the actions of pages that show the switch. */
export function powerAlertsChoice(form: FormData): boolean | null {
  if (form.get("intent") !== "power-alerts") return null;
  return form.get("power") === "on";
}
