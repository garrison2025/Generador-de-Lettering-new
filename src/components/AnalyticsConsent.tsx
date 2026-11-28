import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

const ID = 'G-7JZZXQPZ8C';
const KEY = 'lettering-analytics-choice-v1';
const PREFIX = 'lettering_ga';
type Choice = 'yes' | 'no' | null;
type AnalyticsWindow = Window & { dataLayer?: unknown[]; [key: string]: unknown };
let initialized = false;
let lastPage = '';
let previousPage = '';

function production() {
  return typeof window !== 'undefined' && ['generadordelettering.org', 'www.generadordelettering.org'].includes(window.location.hostname);
}
function googleTag(..._args: unknown[]) {
  const w = window as unknown as AnalyticsWindow;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push(arguments);
}
function safeLocation() {
  const u = new URL(window.location.href);
  const s = u.searchParams.get('utm_source') || '';
  // Preserve AI campaign attribution without collecting arbitrary query parameters or user text.
  const allowed = /^(?:(?:www\.)?(?:chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com|chat\.deepseek\.com|grok\.com|kimi\.com|doubao\.com|poe\.com|qwen\.ai|meta\.ai|you\.com|chat\.mistral\.ai))$/i;
  const location = u.origin + u.pathname;
  return allowed.test(s) ? location + '?utm_source=' + encodeURIComponent(s.toLowerCase()) : location;
}
function safeReferrer() {
  try { return document.referrer ? new URL(document.referrer).origin + '/' : ''; } catch { return ''; }
}
function setDisabled(disabled: boolean) {
  (window as unknown as AnalyticsWindow)['ga-disable-' + ID] = disabled;
}
function startAnalytics() {
  if (!production()) return;
  setDisabled(false);
  const page = safeLocation();
  const referrer = previousPage || safeReferrer();
  if (!initialized) {
    initialized = true;
    googleTag('js', new Date());
    googleTag('config', ID, {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_prefix: PREFIX, cookie_flags: 'SameSite=Lax;Secure',
      page_location: page, page_referrer: referrer
    });
    const script = document.createElement('script');
    script.id = 'lettering-ga4';
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(script);
  }
  if (lastPage === page) return;
  googleTag('set', { page_location: page, page_referrer: referrer });
  googleTag('event', 'page_view', { send_to: ID, page_location: page, page_referrer: referrer });
  lastPage = page;
  previousPage = window.location.origin + window.location.pathname;
}
function stopAnalytics() {
  setDisabled(true);
  lastPage = '';
  previousPage = '';
  // Clear only analytics cookies owned by this integration, not AdSense cookies.
  for (const item of document.cookie.split(';')) {
    const name = item.split('=')[0].trim();
    if (!name.startsWith(PREFIX + '_')) continue;
    for (const domain of ['', '; domain=generadordelettering.org', '; domain=.generadordelettering.org']) {
      document.cookie = name + '=; Max-Age=0; path=/; Secure; SameSite=Lax' + domain;
    }
  }
}
export default function AnalyticsConsent() {
  const route = useLocation();
  const [ready, setReady] = useState(false);
  const [choice, setChoice] = useState<Choice>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!production()) return;
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === 'yes' || saved === 'no') setChoice(saved);
    } catch { /* storage blocked: ask again */ }
    setReady(true);
    const open = () => setExpanded(true);
    window.addEventListener('lettering-analytics-settings', open);
    return () => window.removeEventListener('lettering-analytics-settings', open);
  }, []);
  useEffect(() => {
    if (!ready || !production()) return;
    if (choice === 'yes') startAnalytics(); else stopAnalytics();
  }, [ready, choice, route.pathname, route.search]);
  function choose(value: 'yes' | 'no') {
    if (value === 'no') stopAnalytics();
    try { localStorage.setItem(KEY, value); } catch { /* valid for this visit */ }
    setChoice(value);
    setExpanded(false);
  }
  if (!ready || (choice !== null && !expanded)) return null;
  return (
    <section aria-label="Preferencias de analítica" className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center gap-3">
        <p className="text-sm text-gray-700 flex-1">Con tu permiso utilizamos Google Analytics para medir las visitas y su origen. No enviamos el texto que escribes ni tus diseños. Puedes rechazar sin perder funciones. <Link className="underline" to="/politica-de-privacidad">Más información</Link>.</p>
        <div className="flex gap-2 flex-wrap">
          <button type="button" onClick={() => choose('no')} className="rounded border border-gray-300 px-4 py-2 text-sm font-medium">Rechazar</button>
          <button type="button" onClick={() => choose('yes')} className="rounded border border-gray-300 px-4 py-2 text-sm font-medium">Aceptar analítica</button>
        </div>
      </div>
    </section>
  );
}
