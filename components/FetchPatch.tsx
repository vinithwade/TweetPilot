"use client";

import { useEffect } from "react";

// ngrok's free tier serves a browser-warning interstitial that intercepts
// fetch/XHR requests (they never reach our server). Adding this header to every
// request tells ngrok to skip it. Harmless on non-ngrok hosts (server ignores
// the header). Patches once, client-side.
export function FetchPatch() {
  useEffect(() => {
    const w = window as unknown as { __fetchPatched?: boolean };
    if (w.__fetchPatched) return;
    const orig = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init: RequestInit = {}) => {
      const headers = new Headers(init.headers || {});
      headers.set("ngrok-skip-browser-warning", "true");
      return orig(input, { ...init, headers });
    };
    w.__fetchPatched = true;
  }, []);
  return null;
}
