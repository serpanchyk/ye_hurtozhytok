import { useEffect } from "react";
import { useLocation, useNavigation } from "react-router";

import { SECTIONS } from "./sections";

/**
 * Page data asked for ahead of a tap: on a finger (or mouse button) going
 * down on a link, and for the other bottom-menu sections once a page has
 * settled. The service worker (public/sw.js) fetches it and hands it to the
 * navigation that asks for the same address within 30 seconds. Safari does
 * not support <link rel="prefetch">, so React Router's own prefetch would do
 * nothing on iPhones.
 */

// Addresses that are files or actions, not pages with data.
const NOT_PAGES =
  /^\/(auth|logout|media|push|telegram|work\/export)(\/|$)|\.ics$/;

/** The address React Router fetches a page's data from, or null if it has none. */
export function dataUrl(href: string, here: string): string | null {
  let url: URL;
  try {
    url = new URL(href, here);
  } catch {
    return null;
  }
  const current = new URL(here);
  if (url.origin !== current.origin || NOT_PAGES.test(url.pathname))
    return null;
  // Only a change of hash (a picture opening) fetches nothing.
  if (url.pathname === current.pathname && url.search === current.search)
    return null;
  url.hash = "";
  url.searchParams.delete("index");
  url.pathname =
    url.pathname === "/"
      ? "/_root.data"
      : `${url.pathname.replace(/\/$/, "")}.data`;
  return url.href;
}

function askAhead(href: string) {
  const url = dataUrl(href, location.href);
  const worker = navigator.serviceWorker?.controller;
  if (url && worker && navigator.onLine) worker.postMessage({ ahead: url });
}

export function usePrefetch() {
  const { pathname, search } = useLocation();
  const idle = useNavigation().state === "idle";

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (
        link instanceof HTMLAnchorElement &&
        !link.target &&
        !link.hasAttribute("download")
      )
        askAhead(link.href);
    };
    document.addEventListener("pointerdown", onDown, {
      capture: true,
      passive: true,
    });
    return () =>
      document.removeEventListener("pointerdown", onDown, { capture: true });
  }, []);

  // The other sections of the bottom menu, once this page has settled.
  useEffect(() => {
    if (!idle) return;
    const id = setTimeout(() => {
      for (const s of SECTIONS) if (s.to !== pathname) askAhead(s.to);
    }, 600);
    return () => clearTimeout(id);
  }, [pathname, search, idle]);
}
