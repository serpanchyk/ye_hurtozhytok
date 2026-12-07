import type { ReactNode } from "react";

import { fmtMin, type Slot } from "~/lib/booking";
import { rangesLabel } from "~/lib/power";

const DAY = 24 * 60;
const C = 160;
const R = 112;
/** Where the times of a cut stand, outside the ring. */
const LABEL_R = 143;

function at(minute: number, radius: number) {
  const a = (minute / DAY) * 2 * Math.PI - Math.PI / 2;
  return { x: C + radius * Math.cos(a), y: C + radius * Math.sin(a) };
}

/** Minutes between two points of the ring, either way round. */
const apart = (a: number, b: number) => {
  const d = Math.abs(a - b) % DAY;
  return Math.min(d, DAY - d);
};

/** An arc of the ring from `startMin` to `endMin`, drawn by dashes (pathLength is the day). */
function Arc({
  slot,
  className,
  style,
}: {
  slot: Slot;
  className: string;
  style?: React.CSSProperties;
}) {
  return (
    <circle
      className={className}
      cx={C}
      cy={C}
      r={R}
      pathLength={DAY}
      transform={`rotate(-90 ${C} ${C})`}
      style={{
        strokeDasharray: `${slot.endMin - slot.startMin} ${DAY}`,
        strokeDashoffset: -slot.startMin,
        ...style,
      }}
    />
  );
}

/**
 * The day as a 24-hour ring, 00:00 at the top: power cuts are amber arcs with
 * their times at the ends, the past is dimmed and a red dot is now. Usually
 * there is one cut of a few hours, so the centre carries the main news.
 */
export function PowerDial({
  outages,
  nowMin,
  small,
  children,
}: {
  outages: readonly Slot[];
  nowMin: number | null;
  small?: boolean;
  children?: ReactNode;
}) {
  const now = nowMin === null ? null : at(nowMin, R);
  const labels = small
    ? []
    : outages.flatMap((o) =>
        // A short cut gets one label: two would overlap.
        o.endMin - o.startMin >= 75
          ? [o.startMin, o.endMin]
          : [Math.round((o.startMin + o.endMin) / 2)],
      );
  return (
    <div
      className={`dial${small ? " dial-sm" : ""}`}
      role="img"
      aria-label={
        outages.length
          ? `Без світла ${rangesLabel(outages)}`
          : "Відключень немає"
      }
    >
      <svg viewBox="0 0 320 320" aria-hidden="true">
        <circle className="dial-track" cx={C} cy={C} r={R} />
        <Arc
          slot={{ startMin: nowMin ?? 0, endMin: DAY }}
          className="dial-ahead"
        />
        {!small &&
          Array.from({ length: 24 }, (_, h) => {
            const main = h % 6 === 0;
            const a = at(h * 60, R - 18);
            const b = at(h * 60, R - (main ? 27 : 22));
            return (
              <line
                key={h}
                className={main ? "dial-tick main" : "dial-tick"}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
              />
            );
          })}
        {!small &&
          [0, 6, 12, 18]
            // An hour gives way to a cut's time standing near it.
            .filter((h) => !labels.some((m) => apart(m, h * 60) < 100))
            .map((h) => {
              const p = at(h * 60, LABEL_R);
              return (
                <text
                  key={h}
                  className="dial-hour"
                  x={p.x}
                  y={p.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {String(h).padStart(2, "0")}
                </text>
              );
            })}
        {outages.map((o, i) => (
          <Arc
            key={o.startMin}
            slot={o}
            className="dial-cut"
            style={{ animationDelay: `${0.15 + i * 0.12}s` }}
          />
        ))}
        {nowMin !== null && nowMin > 0 && (
          <Arc slot={{ startMin: 0, endMin: nowMin }} className="dial-past" />
        )}
        {labels.map((m, i) => {
          const p = at(m, LABEL_R);
          const label =
            outages.find((o) => o.startMin === m || o.endMin === m) ??
            outages.find((o) => o.startMin < m && m < o.endMin);
          const text =
            label && label.startMin !== m && label.endMin !== m
              ? `${fmtMin(label.startMin)}–${fmtMin(label.endMin)}`
              : fmtMin(m);
          return (
            <text
              key={`${m}-${i}`}
              className="dial-time"
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {text}
            </text>
          );
        })}
        {now && (
          <g className="dial-now">
            <circle className="dial-now-pulse" cx={now.x} cy={now.y} r={9} />
            <circle className="dial-now-dot" cx={now.x} cy={now.y} r={7} />
          </g>
        )}
      </svg>
      {children && <div className="dial-centre">{children}</div>}
    </div>
  );
}
