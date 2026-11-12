import type { Config } from "@react-router/dev/config";

export default {
  ssr: true,
  // The whole route map comes with the first page: a move to a section not
  // seen yet then needs one request (its data), not a /__manifest one first.
  // Every request crosses the Pages gateway, so a round trip costs.
  routeDiscovery: { mode: "initial" },
  future: {
    v8_viteEnvironmentApi: true,
  },
} satisfies Config;
