import { describe, expect, it } from "vitest";

import { dataUrl } from "./prefetch";

const HERE = "https://app.test/services";

describe("dataUrl", () => {
  it("matches the address React Router fetches page data from", () => {
    expect(dataUrl("/", HERE)).toBe("https://app.test/_root.data");
    expect(dataUrl("/laundry", HERE)).toBe("https://app.test/laundry.data");
    expect(dataUrl("/machines/6-2?d=2026-12-10", HERE)).toBe(
      "https://app.test/machines/6-2.data?d=2026-12-10",
    );
    expect(dataUrl("https://app.test/me/#top", HERE)).toBe(
      "https://app.test/me.data",
    );
  });

  it("skips other sites, files and actions", () => {
    expect(dataUrl("https://t.me/x", HERE)).toBeNull();
    expect(dataUrl("/logout", HERE)).toBeNull();
    expect(dataUrl("/auth/google", HERE)).toBeNull();
    expect(dataUrl("/media/a.webp", HERE)).toBeNull();
    expect(dataUrl("/work/export", HERE)).toBeNull();
    expect(dataUrl("/bookings/3/calendar.ics", HERE)).toBeNull();
  });

  it("skips the page that is open, a picture opening included", () => {
    expect(dataUrl("/services", HERE)).toBeNull();
    expect(dataUrl("/services#photo-2", HERE)).toBeNull();
  });
});
