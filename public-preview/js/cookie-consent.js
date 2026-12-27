(() => {
  "use strict";
  const KEY = "sd_cookie_consent_v1";
  const VERSION = 1;
  const COOKIE_POLICY_URL = /github\.io$/i.test(location.hostname) ? "cookies.html" : "/cookies";
  // SD-META-SDK-20261227. Load only on an explicit event with current marketing consent.
  const path = location.pathname.replace(/\/$/, "");
  const hotel = /^\/deals\/[a-z0-9-]+$/i.test(path) || path === "/dea";
  const receipt = path === "/boeking-bevestiging";
  const prefix = "sd-meta-purchase:";
  const PIXEL = "1729193128745713";
  let pixelReady;
  let hotelRendered = false, viewed = false, started = false;

  function allowed() {
    try {
      const c = readConsent();
      return location.protocol === "https:" && /^(www\.)?seasondeals\.nl$/.test(location.hostname)
        && c?.marketing === true && c.metaVersion === 1
        && sessionStorage.getItem("sd_internal_test") !== "1"
        && new URLSearchParams(location.search).get("sd_test") !== "1";
    } catch { return false; }
  }

  function clearMeta() {
    try {
      for (const name of ["_fbp","_fbc"]) {
        for (const domain of ["","; Domain=seasondeals.nl"])
          document.cookie = name + "=; Max-Age=0; Path=/; Secure; SameSite=Lax" + domain;
      }
      for (const key of ["lastExternalReferrer","lastExternalReferrerTime"]) localStorage.removeItem(key);
      Object.keys(localStorage).filter(k => k.startsWith(prefix)).forEach(k => localStorage.removeItem(k));
    } catch {}
  }

  // Meta reads the current URL and referrer. Fail closed for unknown parameters,
  // payment capabilities, and URLs from non-public flows.
  function publicContext() {
    const safe = url => {
      if ((url.hash && !/^#(?:boeken|kamers|beschikbaarheid|deals)$/.test(url.hash)) || url.username || url.password) return false;
      for (const [k,v] of url.searchParams) {
        if (/^(?:id|guests)$/.test(k) && /^\d{1,8}$/.test(v)) continue;
        if (/^(?:checkin|checkout)$/.test(k) && /^\d{4}-\d{2}-\d{2}$/.test(v)) continue;
        if (/^utm_(?:source|medium|campaign|content|term)$/.test(k) && /^[a-z0-9_-]{1,100}$/i.test(v)) continue;
        if (k === "fbclid" && /^[a-z0-9_-]{10,500}$/i.test(v)) continue;
        return false;
      }
      return true;
    };
    if (!safe(new URL(location.href)) || (receipt && location.search)) return false;
    if (!document.referrer) return true;
    const prev = new URL(document.referrer);
    return prev.origin === location.origin
      ? /^\/(?:deals\/[a-z0-9-]+|dea|hotel-aanbiedingen-[a-z-]+|hotelaanbiedingen|inspiratie|over-ons|cookies|privacy)?\/?$/i.test(prev.pathname) && safe(prev)
      : prev.pathname === "/" && !prev.search && !prev.hash;
  }

  function loadPixel() {
    if (pixelReady) return pixelReady;
    if (window.fbq || window._fbq) return Promise.resolve(null);
    const fbq = function () {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
      else fbq.queue.push(arguments);
    };
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    fbq.disablePushState = true;
    window.fbq = window._fbq = fbq;
    pixelReady = new Promise(resolve => {
      const script = document.createElement("script");
      script.async = true;
      script.referrerPolicy = "no-referrer";
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      script.onerror = () => resolve(null);
      script.onload = () => {
        if (!allowed() || !publicContext() || !fbq.callMethod) return resolve(null);
        fbq("set", "autoConfig", false, PIXEL);
        fbq("optOut", PIXEL, "AutomaticMatchingForPartnerIntegrations");
        fbq("optOut", PIXEL, "LastExternalReferrer");
        fbq("init", PIXEL);
        resolve(fbq);
      };
      document.head.appendChild(script);
    });
    return pixelReady;
  }

  async function send(ev, data = {}, options = {}) {
    if (!allowed() || !publicContext()) return false;
    const fbq = await loadPixel();
    if (!fbq || !allowed() || !publicContext()) return false;
    fbq("trackSingle", PIXEL, ev, data, options);
    return true;
  }

  async function purchase(b) {
    if (!receipt || !allowed() || !Number.isFinite(b?.amount) || b.amount <= 0 ||
        b.currency !== "EUR" || typeof b.fingerprint !== "function") return;
    const amount = b.amount;
    const hash = await b.fingerprint();
    const eid = Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2,"0")).join("");
    const key = prefix+eid;
    const once = async () => {
      if (!allowed() || localStorage.getItem(key)) return;
      if (await send("Purchase", {value:amount, currency:"EUR"}, {eventID:eid}) && allowed())
        localStorage.setItem(key, "1");
    };
    if (navigator.locks) await navigator.locks.request(key, once);
    else await once();
  }

  function view() {
    if (hotel && hotelRendered && !viewed && allowed()) {
      viewed = true;
      send("ViewContent").catch(() => {});
    }
  }
  window.addEventListener("sd:hotel-rendered", () => {
    hotelRendered = true;
    try { view(); } catch {}
  });
  window.addEventListener("sd:checkout-start", () => {
    try {
      if (hotel && !started && allowed()) {
        started = true;
        send("InitiateCheckout").catch(() => {});
      }
    } catch {}
  });
  window.addEventListener("sd:paid-confirmed", event => { purchase(event.detail).catch(() => {}); });
  function syncMeta() {
    try {
      const c = readConsent();
      if (c?.marketing !== true || c.metaVersion !== 1) {
        if (pixelReady) window.fbq?.("consent", "revoke");
        clearMeta();
      } else {
        if (pixelReady && allowed()) window.fbq?.("consent", "grant");
        view();
      }
    } catch {}
  }
  window.addEventListener("storage", event => { if (!event.key || event.key === KEY) syncMeta(); });

  if (path === "/cookies" || path === "/privacy") {
    const section = document.createElement("section");
    section.className = "content-section";
    section.innerHTML = '<h2>Advertentiemeting met Meta</h2><p>Alleen met jouw marketingtoestemming delen we via de Meta-pixel met Meta Platforms Ireland welke hotelpagina je bekijkt, of je begint met afrekenen en of je boeking betaald en bevestigd is. Zo meten en verbeteren we onze advertenties op Facebook en Instagram. Meta ontvangt ook je IP-adres, browsergegevens, de paginalink (eventueel met verblijfsdatums en campagnegegevens), de verwijzende website en bij aankoop het bedrag, de valuta en een afgeleid kenmerk. Meta kan dit koppelen aan je account.</p><p>De cookies _fbp (browser) en _fbc (advertentieklik) blijven maximaal 90 dagen staan. Meta kan de herkomst van het bezoek in je browser onthouden (lastExternalReferrer en lastExternalReferrerTime). In je browser voorkomt sd-meta-purchase:* dat een boeking dubbel telt, totdat je de opslag wist of je toestemming intrekt. <a href="https://www.facebook.com/privacy/policy/" rel="noreferrer">Privacybeleid van Meta</a> · <a href="#" data-cookie-settings>Cookievoorkeuren wijzigen</a>.</p>';
    const after = Array.from(document.querySelectorAll("h2")).find(h => /Google Ads|Huidig overzicht/.test(h.textContent));
    after?.closest("section")?.after(section);
  }

  let consent = readConsent();
  applyConsent(consent);
  if (!consent || (consent.marketing === true && consent.metaVersion !== 1)) showBanner();
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-cookie-settings]");
    if (!trigger) return;
    event.preventDefault();
    openSettings();
  });

  function readConsent() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || "null");
      return value && value.version === VERSION ? value : null;
    } catch { return null; }
  }

  function saveConsent(categories) {
    const previous = consent;
    consent = { version: VERSION, metaVersion: 1, necessary: true, analytics: Boolean(categories.analytics), marketing: Boolean(categories.marketing), updated_at: new Date().toISOString() };
    localStorage.setItem(KEY, JSON.stringify(consent));
    applyConsent(consent);
    document.querySelector(".sd-cookie-banner")?.remove();
    document.querySelector(".sd-cookie-modal")?.remove();
    if (previous && ((previous.analytics && !consent.analytics) || (previous.marketing && !consent.marketing))) location.reload();
  }

  function applyConsent(value) {
    const active = value || { necessary: true, analytics: false, marketing: false };
    document.documentElement.dataset.cookieAnalytics = String(Boolean(active.analytics));
    document.documentElement.dataset.cookieMarketing = String(Boolean(active.marketing));
    loadConfiguredScripts("analytics", active.analytics);
    loadConfiguredScripts("marketing", active.marketing);
    syncMeta();
    window.dispatchEvent(new CustomEvent("seasondeals:consent", { detail: active }));
  }

  function loadConfiguredScripts(category, allowed) {
    if (!allowed) return;
    const scripts = window.SEASONDEALS_COOKIE_SCRIPTS?.[category] || [];
    scripts.forEach((entry, index) => {
      const config = typeof entry === "string" ? { src: entry } : entry;
      const id = config.id || `sd-${category}-${index}`;
      if (!config.src || document.getElementById(id)) return;
      const script = document.createElement("script");
      script.id = id; script.src = config.src; script.async = config.async !== false;
      if (config.attributes) Object.entries(config.attributes).forEach(([key, value]) => script.setAttribute(key, value));
      document.head.appendChild(script);
    });
  }

  function showBanner() {
    const banner = document.createElement("section");
    banner.className = "sd-cookie-banner";
    banner.setAttribute("aria-label", "Cookievoorkeuren");
    banner.innerHTML = `<div><h2>Jij bepaalt wat we mogen meten</h2><p>Noodzakelijke cookies staan altijd aan. Met je toestemming gebruiken we Google Analytics voor statistieken en Google Ads en Meta voor advertentiemeting en persoonlijkere advertenties. Lees meer in ons <a href="${COOKIE_POLICY_URL}">cookiebeleid</a>.</p></div><div class="sd-cookie-actions"><button type="button" data-cookie-necessary>Alleen noodzakelijk</button><button type="button" data-cookie-customize>Zelf kiezen</button><button class="is-primary" type="button" data-cookie-accept>Alles accepteren</button></div>`;
    document.body.appendChild(banner);
    banner.querySelector("[data-cookie-necessary]").addEventListener("click", () => saveConsent({ analytics: false, marketing: false }));
    banner.querySelector("[data-cookie-customize]").addEventListener("click", openSettings);
    banner.querySelector("[data-cookie-accept]").addEventListener("click", () => saveConsent({ analytics: true, marketing: true }));
  }

  function openSettings() {
    document.querySelector(".sd-cookie-modal")?.remove();
    const value = consent || { analytics: false, marketing: false };
    const modal = document.createElement("div");
    modal.className = "sd-cookie-modal";
    modal.innerHTML = `<div class="sd-cookie-dialog" role="dialog" aria-modal="true" aria-labelledby="sd-cookie-title"><button class="sd-cookie-close" type="button" aria-label="Sluiten">×</button><span class="kicker orange">Privacyvriendelijke standaard</span><h2 id="sd-cookie-title">Cookievoorkeuren</h2><p>Kies welke categorieën SeasonDeals mag gebruiken. Noodzakelijke opslag staat altijd aan. Andere technieken worden alleen geladen na jouw toestemming.</p><div class="sd-cookie-options"><label class="sd-cookie-option"><div><strong>Noodzakelijk</strong><span>Nodig voor beveiliging, sessies, checkout en het onthouden van deze keuze.</span></div><input type="checkbox" checked disabled></label><label class="sd-cookie-option"><div><strong>Analytisch</strong><span>Helpt ons geanonimiseerd begrijpen welke pagina’s goed werken.</span></div><input name="analytics" type="checkbox"${value.analytics ? " checked" : ""}></label><label class="sd-cookie-option"><div><strong>Marketing</strong><span>Google Ads en Meta meten advertentieresultaten. Meta ontvangt hotelbezoeken, gestarte betalingen en betaalde boekingen met bedrag.</span></div><input name="marketing" type="checkbox"${value.marketing && value.metaVersion === 1 ? " checked" : ""}></label></div><div class="sd-cookie-dialog-actions"><button type="button" data-cookie-reject>Alles weigeren</button><button class="is-primary" type="button" data-cookie-save>Voorkeuren opslaan</button></div></div>`;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.querySelector(".sd-cookie-close").addEventListener("click", close);
    modal.addEventListener("click", event => { if (event.target === modal) close(); });
    modal.querySelector("[data-cookie-reject]").addEventListener("click", () => saveConsent({ analytics: false, marketing: false }));
    modal.querySelector("[data-cookie-save]").addEventListener("click", () => saveConsent({ analytics: modal.querySelector('[name="analytics"]').checked, marketing: modal.querySelector('[name="marketing"]').checked }));
    modal.querySelector('[name="analytics"]').focus();
  }
})();
