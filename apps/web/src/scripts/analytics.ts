/**
 * Google Analytics 4, only after the visitor accepts analytics cookies. Until then (and if
 * they say no) nothing is loaded from Google and no cookie is set. Advertising features stay
 * off either way. Cloudflare Web Analytics needs no consent: it sets no cookies.
 */

const KEY = "mh-analytics-consent";
type Choice = "granted" | "denied";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const gaId = () => document.querySelector<HTMLMetaElement>('meta[name="mh-ga"]')?.content ?? "";

function readChoice(): Choice | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

function saveChoice(choice: Choice) {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    /* private mode: ask again next visit */
  }
}

function loadGoogleAnalytics(id: string) {
  if (window.gtag) return;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() {
    // gtag.js reads the arguments object itself, not an array.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("js", new Date());
  window.gtag("config", id);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);
}

/** Google Analytics' cookies: _ga and _ga_<id>, set on the site's domain. */
function clearGoogleCookies() {
  const host = location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]!.trim();
    if (!name.startsWith("_ga")) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
    }
  }
}

/** Sends an event to Google Analytics when the visitor has allowed it; otherwise does nothing. */
export function track(name: string, params: Record<string, unknown> = {}) {
  window.gtag?.("event", name, params);
}

export function initConsent() {
  const id = gaId();
  if (!id) return;
  const banner = document.querySelector<HTMLElement>("[data-consent]");
  const choice = readChoice();
  if (choice === "granted") loadGoogleAnalytics(id);
  else if (choice === null && banner) banner.hidden = false;

  banner?.querySelectorAll<HTMLButtonElement>("[data-consent-choice]").forEach((button) =>
    button.addEventListener("click", () => {
      const next = button.dataset.consentChoice as Choice;
      const before = readChoice();
      saveChoice(next);
      banner.hidden = true;
      if (next === "granted") loadGoogleAnalytics(id);
      else if (before === "granted") {
        // Stop the script that's already running, and remove what it stored.
        clearGoogleCookies();
        location.reload();
      }
    }),
  );

  // "Cookie settings" links, in the footer and on the privacy page.
  document.querySelectorAll<HTMLButtonElement>("[data-cookie-settings]").forEach((button) => {
    button.hidden = false;
    button.addEventListener("click", () => {
      if (!banner) return;
      banner.hidden = false;
      banner.querySelector<HTMLButtonElement>("[data-consent-choice]")?.focus();
    });
  });
}
