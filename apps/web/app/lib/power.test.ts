import { describe, expect, it } from "vitest";

import {
  mergeSlots,
  morningMessage,
  overlapping,
  parseSchedule,
  inLabel,
  powerAt,
  powerStatus,
  rangesLabel,
  warningsDue,
} from "./power";
import { kyivMinuteToUtc } from "./time";

// As Львівобленерго sends it in `rawHtml`.
const HTML = `<div><p><b>Графік погодинних відключень на 08.12.2026</b></p>
<p><b>Інформація станом на 21:14 07.12.2026</b></p>
<p>Група 1.1. Електроенергії немає з 06:00 до 09:00, з 16:00 до 20:00.</p>
<p>Група 1.2. Електроенергії немає з 08:00 до 12:00.</p>
<p>Група 2.1. Електроенергії немає з 22:00 до 24:00.</p>
</div>`;

describe("parseSchedule", () => {
  it("reads the date, the time of the update and the group's cuts", () => {
    expect(parseSchedule(HTML)).toEqual({
      date: "2026-12-08",
      asOf: "21:14, 7 грудня",
      outages: [
        { startMin: 360, endMin: 540 },
        { startMin: 960, endMin: 1200 },
      ],
    });
  });

  it("does not mix up 1.1 with 1.2 or 2.1", () => {
    expect(parseSchedule(HTML, "1.2")?.outages).toEqual([
      { startMin: 480, endMin: 720 },
    ]);
    expect(parseSchedule(HTML, "2.1")?.outages).toEqual([
      { startMin: 1320, endMin: 1440 },
    ]);
  });

  it("knows a group with power all day", () => {
    const html = HTML.replace(
      "Група 1.1. Електроенергії немає з 06:00 до 09:00, з 16:00 до 20:00.",
      "Група 1.1. Електроенергія є.",
    );
    expect(parseSchedule(html)?.outages).toEqual([]);
  });

  it("knows a day without any cuts", () => {
    const html =
      "<p>Графік погодинних відключень на 08.12.2026</p><p>Відключення не плануються.</p>";
    expect(parseSchedule(html)?.outages).toEqual([]);
  });

  it("gives up on text it does not understand", () => {
    expect(parseSchedule("")).toBeNull();
    expect(parseSchedule(HTML, "7.1")).toBeNull();
    expect(
      parseSchedule(
        HTML.replace("з 06:00 до 09:00, з 16:00 до 20:00", "зранку"),
      ),
    ).toBeNull();
    expect(
      parseSchedule(HTML.replace("з 06:00 до 09:00", "з 09:00 до 06:00")),
    ).toBeNull();
  });
});

describe("cuts", () => {
  it("joins touching and overlapping cuts", () => {
    expect(
      mergeSlots([
        { startMin: 600, endMin: 720 },
        { startMin: 480, endMin: 600 },
        { startMin: 900, endMin: 960 },
        { startMin: 930, endMin: 1000 },
      ]),
    ).toEqual([
      { startMin: 480, endMin: 720 },
      { startMin: 900, endMin: 1000 },
    ]);
  });

  it("finds cuts that fall on a booking", () => {
    const cuts = [
      { startMin: 720, endMin: 960 },
      { startMin: 1200, endMin: 1260 },
    ];
    expect(overlapping({ startMin: 660, endMin: 720 }, cuts)).toEqual([]);
    expect(overlapping({ startMin: 900, endMin: 1020 }, cuts)).toEqual([
      cuts[0],
    ]);
  });

  it("tells whether the power is on now", () => {
    const cuts = [{ startMin: 720, endMin: 960 }];
    expect(powerAt(cuts, 800)).toEqual({ off: true, until: 960 });
    expect(powerAt(cuts, 600)).toEqual({ off: false, next: cuts[0] });
    expect(powerAt(cuts, 960)).toEqual({ off: false, next: null });
  });

  it("labels the ranges", () => {
    expect(
      rangesLabel([
        { startMin: 720, endMin: 960 },
        { startMin: 1320, endMin: 1440 },
      ]),
    ).toBe("12:00–16:00, 22:00–24:00");
  });
});

describe("pushes", () => {
  const row = (date: string, startMin: number, endMin: number, id = 1) => ({
    id,
    date,
    startMin,
    endMin,
    warnedAt: null as number | null,
  });

  it("warns within 30 minutes before the start, once", () => {
    const r = row("2026-12-08", 720, 960);
    const at = (min: number) => kyivMinuteToUtc("2026-12-08", min);
    expect(warningsDue([r], at(689))).toEqual([]);
    expect(warningsDue([r], at(690))).toEqual([r]);
    expect(warningsDue([r], at(719))).toEqual([r]);
    expect(warningsDue([r], at(720))).toEqual([]);
    expect(warningsDue([{ ...r, warnedAt: 1 }], at(700))).toEqual([]);
  });

  it("warns at 23:30 for a cut at midnight", () => {
    const r = row("2026-12-09", 0, 120);
    expect(warningsDue([r], kyivMinuteToUtc("2026-12-08", 1420))).toEqual([r]);
  });

  it("does not warn about a cut that only goes on past midnight", () => {
    const night = [
      row("2026-12-08", 1320, 1440, 1),
      row("2026-12-09", 0, 120, 2),
    ];
    expect(
      warningsDue(night, kyivMinuteToUtc("2026-12-08", 1420)).map((r) => r.id),
    ).toEqual([]);
  });

  it("lists in the morning only the cuts still ahead", () => {
    const cuts = [
      { startMin: 360, endMin: 420 },
      { startMin: 720, endMin: 960 },
    ];
    expect(morningMessage(cuts, 420)?.body).toBe(
      "12:00–16:00. Нагадаємо за 30 хвилин до кожного.",
    );
    expect(morningMessage(cuts, 960)).toBeNull();
  });
});

describe("powerStatus", () => {
  const cut = (startMin: number, endMin: number) => ({ startMin, endMin });

  it("counts down to the cut and to the power coming back", () => {
    expect(powerStatus([cut(720, 960)], [], 640)).toEqual({
      off: false,
      head: "Світло є",
      line: "ще 1 год 20 хв",
      sub: "вимкнуть о 12:00, до 16:00",
    });
    expect(powerStatus([cut(720, 960)], [], 935)).toMatchObject({
      off: true,
      line: "ще 25 хв",
      sub: "увімкнуть о 16:00",
    });
  });

  it("joins a cut until midnight with tomorrow's from 00:00", () => {
    expect(powerStatus([cut(1320, 1440)], [cut(0, 120)], 1380)).toMatchObject({
      off: true,
      line: "ще 3 год",
      sub: "увімкнуть завтра о 02:00",
    });
  });

  it("points to tomorrow when today is over", () => {
    expect(powerStatus([cut(720, 960)], [cut(360, 540)], 1000)).toMatchObject({
      off: false,
      line: "до кінця дня",
      sub: "завтра вимкнуть о 06:00",
    });
    expect(powerStatus(null, [], 600).off).toBeNull();
  });

  it("says hours and minutes", () => {
    expect(inLabel(25)).toBe("25 хв");
    expect(inLabel(120)).toBe("2 год");
    expect(inLabel(245)).toBe("4 год 5 хв");
  });
});
