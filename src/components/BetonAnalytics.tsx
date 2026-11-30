"use client";

import { useEffect, useState } from "react";
import { GoogleAnalytics } from "@next/third-parties/google";
import { BRANDS } from "@/lib/brand";
import { CONSENT_CHANGED_EVENT, readConsent, type ConsentState } from "@/lib/beton-consent";

const GA_ID = BRANDS.beton.gaId;
const DISABLE_KEY = `ga-disable-${GA_ID}` as const;

/** Separate Beton property; only load GA after consent on the public domain. */
export function BetonAnalytics() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!["beton.is", "www.beton.is"].includes(window.location.hostname)) return;

    const analyticsWindow = window as Window & { [DISABLE_KEY]?: boolean };
    const applyConsent = (consent: ConsentState | null) => {
      const granted = consent?.choice === "granted";
      // Removing the component doesn't unload gtag.js. Stop the already loaded
      // tag immediately when consent is withdrawn, including history events.
      analyticsWindow[DISABLE_KEY] = !granted;
      setEnabled(granted);
    };
    const initial = window.setTimeout(() => applyConsent(readConsent()), 0);
    const onChange = (event: Event) => {
      window.clearTimeout(initial);
      applyConsent((event as CustomEvent<ConsentState>).detail);
    };
    window.addEventListener(CONSENT_CHANGED_EVENT, onChange);
    return () => {
      window.clearTimeout(initial);
      window.removeEventListener(CONSENT_CHANGED_EVENT, onChange);
      analyticsWindow[DISABLE_KEY] = true;
    };
  }, []);

  return enabled ? <GoogleAnalytics gaId={GA_ID} /> : null;
}
