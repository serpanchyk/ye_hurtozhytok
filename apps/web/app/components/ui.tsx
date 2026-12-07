import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router";

import { backSteps } from "~/lib/back";
import { SECTIONS, type Tab } from "~/lib/sections";

import {
  BUFFER_MIN,
  CLOSE_MIN,
  OPEN_MIN,
  fmtMin,
  type Slot,
} from "~/lib/booking";
import { clipToHours, rangesLabel } from "~/lib/power";

export type IconName =
  | "washer"
  | "plus"
  | "user"
  | "back"
  | "clock"
  | "bell"
  | "cal"
  | "mail"
  | "info"
  | "check"
  | "chev"
  | "home"
  | "logout"
  | "shield"
  | "horn"
  | "pin"
  | "image"
  | "pencil"
  | "share"
  | "board"
  | "lock"
  | "work"
  | "grid"
  | "walk"
  | "bolt"
  | "x";

/** One SVG sprite per page; icons reference it with <use>. */
export function IconSprite() {
  return (
    <svg
      width="0"
      height="0"
      style={{ position: "absolute" }}
      aria-hidden="true"
    >
      <symbol id="i-washer" viewBox="0 0 24 24">
        <rect x="4" y="2.8" width="16" height="18.4" rx="3.5" />
        <circle cx="12" cy="13" r="4.6" />
        <path d="M9.6 13.6c1.1-.9 2.3.9 4.8 0" />
        <path d="M7.5 6h3" />
      </symbol>
      <symbol id="i-plus" viewBox="0 0 24 24">
        <path d="M12 5v14M5 12h14" />
      </symbol>
      <symbol id="i-user" viewBox="0 0 24 24">
        <circle cx="12" cy="8.5" r="3.8" />
        <path d="M4.8 20c1.2-3.6 4-5.3 7.2-5.3s6 1.7 7.2 5.3" />
      </symbol>
      <symbol id="i-back" viewBox="0 0 24 24">
        <path d="M14.5 5.5 8 12l6.5 6.5" />
      </symbol>
      <symbol id="i-clock" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8.6" />
        <path d="M12 7.5V12l3 2" />
      </symbol>
      <symbol id="i-bell" viewBox="0 0 24 24">
        <path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z" />
        <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
      </symbol>
      <symbol id="i-horn" viewBox="0 0 24 24">
        <path d="M4 10v4a1.5 1.5 0 0 0 1.5 1.5H7l9 4.5V4L7 8.5H5.5A1.5 1.5 0 0 0 4 10z" />
        <path d="M7.5 15.5 9 20.5h2.5" />
        <path d="M19.5 9.5a3.5 3.5 0 0 1 0 5" />
      </symbol>
      <symbol id="i-pin" viewBox="0 0 24 24">
        <path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z" />
        <circle cx="12" cy="10" r="2.4" />
      </symbol>
      <symbol id="i-image" viewBox="0 0 24 24">
        <rect x="3.5" y="4.5" width="17" height="15" rx="3.2" />
        <circle cx="9" cy="10" r="1.8" />
        <path d="m4 17 5-4.5 4 3.5 3-2.5 4.5 3.8" />
      </symbol>
      <symbol id="i-pencil" viewBox="0 0 24 24">
        <path d="M4.5 19.5l1-4L15.8 5.2a2 2 0 0 1 2.9 0l.1.1a2 2 0 0 1 0 2.9L8.5 18.5z" />
        <path d="M13.8 7.2l3 3" />
      </symbol>
      <symbol id="i-share" viewBox="0 0 24 24">
        <path d="M12 14.5V3.5M8 7.5l4-4 4 4" />
        <path d="M8.5 10.5H7a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6.5a2 2 0 0 0-2-2h-1.5" />
      </symbol>
      <symbol id="i-x" viewBox="0 0 24 24">
        <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
      </symbol>
      <symbol id="i-cal" viewBox="0 0 24 24">
        <rect x="3.8" y="5" width="16.4" height="15.2" rx="3.2" />
        <path d="M3.8 9.8h16.4M8.3 3v4M15.7 3v4" />
      </symbol>
      <symbol id="i-mail" viewBox="0 0 24 24">
        <rect x="3" y="5" width="18" height="14" rx="3.2" />
        <path d="m4 7 8 6 8-6" />
      </symbol>
      <symbol id="i-info" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="8.6" />
        <path d="M12 11v5.2M12 7.8v.2" />
      </symbol>
      <symbol id="i-check" viewBox="0 0 24 24">
        <path d="m5.5 12.5 4 4 9-9.5" />
      </symbol>
      <symbol id="i-chev" viewBox="0 0 24 24">
        <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
      </symbol>
      <symbol id="i-home" viewBox="0 0 24 24">
        <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z" />
      </symbol>
      <symbol id="i-logout" viewBox="0 0 24 24">
        <path d="M14 4h3.5A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5H14" />
        <path d="M10 8l-4 4 4 4M6 12h9" />
      </symbol>
      <symbol id="i-board" viewBox="0 0 24 24">
        <rect x="3.5" y="4" width="17" height="16" rx="3.5" />
        <path d="M9.2 4v16M14.8 4v16M5.8 8h1.6M11.2 8h1.6M11.2 11.5h1.6M16.6 8h1.6" />
      </symbol>
      {/* «walk» from Tabler Icons (MIT, tabler.io/icons). */}
      <symbol id="i-walk" viewBox="0 0 24 24">
        <circle cx="13" cy="4" r="1" />
        <path d="M7 21l3-4M16 21l-2-4-3-3 1-6M6 12l2-3 4-1 3 3 3 1" />
      </symbol>
      <symbol id="i-grid" viewBox="0 0 24 24">
        <rect x="4" y="4" width="6.5" height="6.5" rx="2" />
        <rect x="13.5" y="4" width="6.5" height="6.5" rx="2" />
        <rect x="4" y="13.5" width="6.5" height="6.5" rx="2" />
        <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" />
      </symbol>
      <symbol id="i-work" viewBox="0 0 24 24">
        <rect x="3.5" y="7.5" width="17" height="12" rx="3" />
        <path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17" />
      </symbol>
      <symbol id="i-lock" viewBox="0 0 24 24">
        <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
        <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
      </symbol>
      <symbol id="i-bolt" viewBox="0 0 24 24">
        <path d="M13.5 2.8 5.5 13.2h6l-1 8 8-10.4h-6z" />
      </symbol>
      <symbol id="i-shield" viewBox="0 0 24 24">
        <path d="M12 3.5 5 6v5.5c0 4.2 3 7.6 7 9 4-1.4 7-4.8 7-9V6z" />
        <path d="m9 12 2.2 2.2L15.5 10" />
      </symbol>
      <symbol id="porthole" viewBox="0 0 200 200">
        <circle
          cx="100"
          cy="100"
          r="96"
          fill="none"
          stroke="#fff"
          strokeWidth="2"
        />
        <circle
          cx="100"
          cy="100"
          r="74"
          fill="none"
          stroke="#fff"
          strokeWidth="10"
        />
        <circle
          cx="100"
          cy="100"
          r="52"
          fill="none"
          stroke="#fff"
          strokeWidth="1.5"
        />
        <path
          d="M58 112c18-14 30 12 56 0s26-12 34-6"
          fill="none"
          stroke="#fff"
          strokeWidth="2"
        />
      </symbol>
      <symbol id="logo-facade" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="lf-ink" x1="0" y1="0" x2=".6" y2="1">
            <stop offset="0" stopColor="#2b2f38" />
            <stop offset="1" stopColor="#0d0f14" />
          </linearGradient>
          <linearGradient id="lf-mine" x1="0" y1="0" x2=".7" y2="1">
            <stop offset="0" stopColor="#4250ee" />
            <stop offset="1" stopColor="#1b23a3" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" rx="23" fill="url(#lf-ink)" />
        <g fill="rgb(255 255 255 / .16)">
          <rect x="20" y="20" width="16" height="16" rx="4.5" />
          <rect x="64" y="20" width="16" height="16" rx="4.5" />
          <rect x="42" y="42" width="16" height="16" rx="4.5" />
          <rect x="20" y="64" width="16" height="16" rx="4.5" />
          <rect x="64" y="64" width="16" height="16" rx="4.5" />
        </g>
        <g fill="#fff">
          <rect x="42" y="20" width="16" height="16" rx="4.5" />
          <rect x="20" y="42" width="16" height="16" rx="4.5" />
          <rect x="42" y="64" width="16" height="16" rx="4.5" />
        </g>
        <rect
          x="64"
          y="42"
          width="16"
          height="16"
          rx="4.5"
          fill="url(#lf-mine)"
        />
      </symbol>
    </svg>
  );
}

export function Icon({ name, small }: { name: IconName; small?: boolean }) {
  return (
    <svg className={small ? "ico sm" : "ico"} aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}

export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="єГуртожиток, головна">
      <svg className="mark" aria-hidden="true">
        <use href="#logo-facade" />
      </svg>
      <span className="wordmark">єГуртожиток</span>
    </Link>
  );
}

/** A row in a glass list that leads somewhere: icon, title, a second line, an optional count. */
export function LinkRow({
  to,
  icon,
  title,
  sub,
  count,
}: {
  to: string;
  icon: IconName;
  title: string;
  sub: string;
  count?: number;
}) {
  return (
    <Link viewTransition className="list-row" to={to}>
      <span className="who-av">
        <Icon name={icon} small />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <b>{title}</b>
        <span className="sub">{sub}</span>
      </span>
      {count ? (
        <span className="count-pill">
          {count}
          <span className="sr-only">, чекають</span>
        </span>
      ) : null}
      <Icon name="chev" small />
    </Link>
  );
}

export function Field() {
  return <div className="field" aria-hidden="true" />;
}

/**
 * Back the way the person came (skipping sent forms); `to` is where it leads
 * when there is no way back in this tab, and without JavaScript.
 */
export function BackButton({ to }: { to: string }) {
  const navigate = useNavigate();
  return (
    <Link
      className="icon-btn"
      to={to}
      aria-label="Назад"
      viewTransition
      onClick={(e) => {
        e.preventDefault();
        const steps = backSteps();
        if (steps !== null) void navigate(steps);
        // Nowhere to go back to: up to `to`, in place of this page, so the
        // page left is not behind it and «Назад» never goes round in circles.
        else void navigate(to, { replace: true, viewTransition: true });
      }}
    >
      <Icon name="back" />
    </Link>
  );
}

export function TopBar({
  back,
  title,
  right,
}: {
  back?: string;
  title?: string;
  right?: ReactNode;
}) {
  return (
    <div className="topbar">
      {back ? <BackButton to={back} /> : <Brand />}
      {title && <span style={{ fontWeight: 600, fontSize: 16 }}>{title}</span>}
      {right ?? (back ? <span style={{ width: 44 }} /> : null)}
    </div>
  );
}

const pct = (m: number) =>
  `${(((m - OPEN_MIN) / (CLOSE_MIN - OPEN_MIN)) * 100).toFixed(3)}%`;
const wid = (a: number, z: number) =>
  `${(((z - a) / (CLOSE_MIN - OPEN_MIN)) * 100).toFixed(3)}%`;

/** A machine's day as one capsule ribbon (the signature move). */
export function DayStrip({
  label,
  bookings,
  mineIds,
  nowMin,
  pick,
  mini,
  outages = [],
}: {
  label: string;
  bookings: readonly (Slot & { id: number })[];
  mineIds: ReadonlySet<number>;
  nowMin: number | null;
  pick?: Slot | null;
  mini?: boolean;
  /** Power cuts, hatched under the bookings. */
  outages?: readonly Slot[];
}) {
  const aria =
    (bookings.length
      ? `${label}: зайнято ${rangesLabel(bookings)}`
      : `${label}: увесь день вільно`) +
    (outages.length ? `; без світла ${rangesLabel(outages)}` : "");
  return (
    <div className="strip" role="img" aria-label={aria}>
      <div className="strip-track">
        {clipToHours(outages).map((o) => (
          <span
            key={`off${o.startMin}`}
            className="seg-off"
            style={{ left: pct(o.startMin), width: wid(o.startMin, o.endMin) }}
          />
        ))}
        {bookings.flatMap((b) => [
          b.startMin - BUFFER_MIN >= OPEN_MIN ? (
            <span
              key={`a${b.id}`}
              className="seg-buf"
              style={{
                left: pct(b.startMin - BUFFER_MIN),
                width: wid(b.startMin - BUFFER_MIN, b.startMin),
              }}
            />
          ) : null,
          b.endMin + BUFFER_MIN <= CLOSE_MIN ? (
            <span
              key={`z${b.id}`}
              className="seg-buf"
              style={{
                left: pct(b.endMin),
                width: wid(b.endMin, b.endMin + BUFFER_MIN),
              }}
            />
          ) : null,
        ])}
        {bookings.map((b) => (
          <span
            key={b.id}
            className={mineIds.has(b.id) ? "seg-mine" : "seg-busy"}
            style={{ left: pct(b.startMin), width: wid(b.startMin, b.endMin) }}
          />
        ))}
        {nowMin !== null && nowMin > OPEN_MIN && (
          <span
            className="seg-past"
            style={{ width: wid(OPEN_MIN, Math.min(nowMin, CLOSE_MIN)) }}
          />
        )}
        {pick && (
          <span
            key="pick"
            className="seg-pick"
            style={{
              left: pct(pick.startMin),
              width: wid(pick.startMin, pick.endMin),
            }}
          />
        )}
      </div>
      {nowMin !== null && nowMin >= OPEN_MIN && nowMin < CLOSE_MIN && (
        <span className="strip-now" style={{ left: pct(nowMin) }} />
      )}
      {!mini && <StripScale />}
    </div>
  );
}

export function StripScale({ className }: { className?: string }) {
  return (
    <div
      className={`strip-scale${className ? ` ${className}` : ""}`}
      aria-hidden="true"
    >
      <span>06</span>
      <span>12</span>
      <span>18</span>
      <span>24</span>
    </div>
  );
}

/** The booking as a document card. */
export function Ticket({
  to,
  heading,
  startMin,
  endMin,
  machine,
  footLeft,
  footRight,
  status,
  big,
  celebrate,
}: {
  celebrate?: boolean;
  to?: string;
  heading: string;
  startMin: number;
  endMin: number;
  machine: string;
  footLeft: ReactNode;
  footRight?: ReactNode;
  status?: string;
  big?: boolean;
}) {
  const body = (
    <>
      <svg className="porthole" aria-hidden="true">
        <use href="#porthole" />
      </svg>
      {celebrate && (
        <span className="splash" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      )}
      {status && (
        <div className="ticket-top">
          <span className="ticket-tag">
            <span className="dot" />
            {status}
          </span>
        </div>
      )}
      <div
        className="ticket-when"
        style={status ? undefined : { marginTop: 0 }}
      >
        {heading}
      </div>
      <div className="ticket-time">
        {fmtMin(startMin)}
        <span className="dash">–</span>
        {fmtMin(endMin)}
      </div>
      <div className="ticket-machine">{machine}</div>
      <div className="ticket-foot">
        <span>{footLeft}</span>
        {footRight}
      </div>
    </>
  );
  const cls = `ticket${big ? " big" : " compact"}${celebrate ? " celebrate" : ""}`;
  return to ? (
    <Link
      className={cls}
      to={to}
      viewTransition
      style={{ display: "block", textDecoration: "none" }}
    >
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export type { Tab };

/** The bottom menu; each section owns its own actions. */
export function TabBar({ active }: { active: Tab }) {
  const index = SECTIONS.findIndex((t) => t.id === active);
  return (
    <nav className="tabbar" aria-label="Розділи">
      {/* One pill under the current section; it glides on page changes. */}
      {index >= 0 && (
        <span
          className="tab-pill"
          aria-hidden="true"
          style={{ gridColumn: index + 1 }}
        />
      )}
      {SECTIONS.map((t, i) => (
        <Link
          key={t.id}
          viewTransition
          className="tab"
          to={t.to}
          style={{ gridColumn: i + 1 }}
          aria-current={active === t.id ? "page" : undefined}
        >
          <Icon name={t.icon} />
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function Port({ free }: { free: boolean }) {
  return (
    <span className={`port ${free ? "free" : "busy"}`} aria-hidden="true" />
  );
}

/** Who made the app: one quiet line, never a banner. */
export const DEVELOPER = {
  handle: "@serpanchyk",
  instagram: "https://www.instagram.com/serpanchyk/",
  linkedin: "https://www.linkedin.com/in/anton-mykhalchuk/",
};

export function Credit({ children }: { children?: ReactNode }) {
  return (
    <p className="credit">
      {children}
      {children && <br />}
      Розробник:{" "}
      <a href={DEVELOPER.instagram} target="_blank" rel="noopener noreferrer">
        {DEVELOPER.handle}
      </a>
      {" · "}
      <a href={DEVELOPER.linkedin} target="_blank" rel="noopener noreferrer">
        LinkedIn
      </a>
    </p>
  );
}
