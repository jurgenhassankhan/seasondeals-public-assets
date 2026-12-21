(() => {
  "use strict";

  const CONFIG = Object.assign({
    dealsEndpoint: "https://xgrq-dkge-tace.n7e.xano.io/api:seasondeals-public/deals",
    dealPage: "deal.html",
    locale: "nl-NL",
    currency: "EUR"
  }, window.SEASONDEALS_CONFIG || {});

  const grid = document.getElementById("deal-grid");
  const message = document.getElementById("deals-message");
  const chips = [...document.querySelectorAll(".filter-chip")];
  const menu = document.getElementById("main-nav");
  const menuToggle = document.getElementById("menu-toggle");
  const cardQuotes = new Map();
  let deals = [];
  let activeFilter = "all";
  let locationQuery = "";
  let searchStay = null;
  const DEALS_PER_PAGE = 8;
  let currentPage = 1;
  let pagination;
  let dealsLoading = false;
  let dealsTimer;
  let dealsSnapshot = null;
  // SD-HOME-20261214: refresh the catalogue, never poll supplier prices on fixed-date cards.
  const catalogRefreshInterval = 2 * 60 * 1000;
  let lastCatalogFetch = 0;
  const catalogKey = "seasondeals:public-cards:v1:" + CONFIG.dealsEndpoint;
  const catalogLifetime = 15 * 60 * 1000;
  let previewUntil = 0;
  let lastSavedAt = 0;

  initTechnicalSeo();
  bindNavigation();
  bindPreviewControls();
  if (grid) {
    bindDealControls();
    restoreCatalog();
    loadDeals();
    document.addEventListener('visibilitychange',()=>{
      if (!document.hidden && Date.now() - lastCatalogFetch >= catalogRefreshInterval) loadDeals();
    });
  }

  function initTechnicalSeo() {
    document.documentElement.lang = "nl";

    setMetaIfMissing("description", "Ontdek exclusieve deals voor hotels, wellness, massages, evenementen en attracties. Boek veilig online en ontvang direct je SeasonDeals-voucher.");
    setMeta("og:type", "website", "property");
    setMeta("og:locale", "nl_NL", "property");
    setMeta("og:site_name", "SeasonDeals", "property");
    setMetaIfMissing("og:description", "Ontdek exclusieve deals voor hotels, wellness, massages, evenementen en attracties bij SeasonDeals.", "property");
    setMeta("twitter:card", "summary_large_image");
    setMeta("twitter:description", "Hot offers, cool prices voor hotels, wellness, massages, evenementen en attracties.");

    const path = window.location.pathname.replace(/\/+$/, "") || "/";
    const isDevelopmentPage = path === "/new-website" || path.includes("/public-preview");

    if (isDevelopmentPage) {
      setMeta("robots", "noindex, nofollow");
      return;
    }

    if (path === "/") {
      setMeta("robots", "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1");
      setCanonical("https://www.seasondeals.nl/");
      setStructuredData("seasondeals-site-schema", {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": "https://www.seasondeals.nl/#organization",
            name: "SeasonDeals",
            url: "https://www.seasondeals.nl/",
            email: "info@seasondeals.nl"
          },
          {
            "@type": "WebSite",
            "@id": "https://www.seasondeals.nl/#website",
            url: "https://www.seasondeals.nl/",
            name: "SeasonDeals",
            inLanguage: "nl-NL",
            publisher: { "@id": "https://www.seasondeals.nl/#organization" }
          }
        ]
      });
    }
  }

  function updateDealStructuredData(publicDeals) {
    const path = window.location.pathname.replace(/\/+$/, "") || "/";
    if (path !== "/" || !Array.isArray(publicDeals)) return;

    // The homepage is an overview, not a single purchasable product.
    // Describe its links without inventing prices, reviews or shipping policies.
    const items = publicDeals.slice(0, 20).map((deal, index) => {
      const detailPath = typeof deal.seo_url === "string" && /^\/deals\/[a-z0-9-]+$/.test(deal.seo_url)
        ? deal.seo_url
        : `${CONFIG.dealPage}?id=${encodeURIComponent(deal.id)}&view=inventory-v2`;
      const page = {
        "@type": "WebPage",
        name: text(deal.title || deal.name, "SeasonDeals deal"),
        url: new URL(detailPath, window.location.origin).href
      };
      const image = getImage(deal);
      if (image) page.image = [image];
      return { "@type": "ListItem", position: index + 1, item: page };
    });

    setStructuredData("seasondeals-deals-schema", {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Actuele SeasonDeals",
      itemListElement: items
    });
  }

  function setMeta(key, value, attribute = "name") {
    let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
    if (!element) {
      element = document.createElement("meta");
      element.setAttribute(attribute, key);
      document.head.appendChild(element);
    }
    element.setAttribute("content", value);
  }

  function setMetaIfMissing(key, value, attribute = "name") {
    if (!document.head.querySelector(`meta[${attribute}="${key}"]`)) setMeta(key, value, attribute);
  }

  function setCanonical(url) {
    let element = document.head.querySelector('link[rel="canonical"]');
    if (!element) {
      element = document.createElement("link");
      element.setAttribute("rel", "canonical");
      document.head.appendChild(element);
    }
    element.setAttribute("href", url);
  }

  function setStructuredData(id, data) {
    let element = document.getElementById(id);
    if (!element) {
      element = document.createElement("script");
      element.id = id;
      element.type = "application/ld+json";
      document.head.appendChild(element);
    }
    element.textContent = JSON.stringify(data);
  }

  function bindNavigation() {
    menuToggle?.addEventListener("click", () => {
      const open = menu.classList.toggle("is-open");
      menuToggle.classList.toggle("is-open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
    });
    menu?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
      menu.classList.remove("is-open");
      menuToggle.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    }));
  }

  function localToday() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  }

  function searchDate(value) {
    if (typeof value === "number" && value > 0) {
      const d = new Date(value);
      return Number.isFinite(d.getTime()) ? d.toISOString().slice(0,10) : "";
    }
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
    const d = new Date(value + "T00:00:00Z");
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === value ? value : "";
  }

  function searchDateError(arrival, departure, today) {
    if (!arrival && !departure) return "";
    if (!arrival || !departure) return "Kies zowel een aankomst- als vertrekdatum, of wis beide datums.";
    if (!searchDate(arrival) || !searchDate(departure)) return "Kies geldige datums.";
    if (arrival < today) return "De aankomstdatum mag niet in het verleden liggen.";
    if (departure <= arrival) return "De vertrekdatum moet na de aankomstdatum liggen.";
    return "";
  }

  function matchesSearchStay(deal, stay) {
    if (!stay) return true;
    if (searchDateError(stay.checkin, stay.checkout, "0000-00-00")) return false;
    const policy = deal.stay_policy;
    const nights = (Date.parse(stay.checkout)-Date.parse(stay.checkin))/86400000;
    if(policy?.enabled===true&&policy.mode==='fixed-options')return policy.options.some(o=>o.checkin===stay.checkin&&o.checkout===stay.checkout);
    if (policy?.enabled === true) {
      return !!searchDate(policy.start) && !!searchDate(policy.end) &&
        stay.checkin >= policy.start && stay.checkout <= policy.end &&
        Number.isInteger(policy.min_nights) && Number.isInteger(policy.max_nights) &&
        nights >= policy.min_nights && nights <= policy.max_nights;
    }
    const start = searchDate(deal.travel_period_start), end = searchDate(deal.travel_period_end);
    if (!start || !end) return false;
    if (deal.source === "provider_sync") return stay.checkin === start && stay.checkout === end;
    return stay.checkin >= start && stay.checkout <= end && nights >= (Number(deal.minimum_nights) || 1);
  }

  function bindDateSearch() {
    const form = document.getElementById("deal-search");
    if (!form) return;
    const legacy = form.querySelectorAll(".search-control")[2];
    const dates = document.createElement("div");
    dates.className = "search-control search-dates";
    dates.innerHTML = `<div class="search-date-fields">
      <label class="control-copy" for="search-checkin"><small>Aankomst</small><input id="search-checkin" name="checkin" type="date" aria-describedby="search-date-hint"></label>
      <label class="control-copy" for="search-checkout"><small>Vertrek</small><input id="search-checkout" name="checkout" type="date" aria-describedby="search-date-hint"></label>
      </div><div class="search-date-options"><small id="search-date-hint">Optioneel</small><button id="clear-search-dates" type="button">Datums wissen</button></div>`;
    legacy?.replaceWith(dates);
    const arrival = document.getElementById("search-checkin"), departure = document.getElementById("search-checkout");
    if (!arrival || !departure) return;
    arrival.min = localToday(); departure.min = localToday();
    const update = () => {
      departure.setCustomValidity("");
      departure.min = arrival.value ? new Date(Date.parse(arrival.value)+86400000).toISOString().slice(0,10) : localToday();
    };
    arrival.addEventListener("input", update);
    departure.addEventListener("input", () => departure.setCustomValidity(""));
    document.getElementById("clear-search-dates").addEventListener("click", () => {
      arrival.value = ""; departure.value = ""; searchStay = null; update(); currentPage = 1; renderDeals();
    });
  }

  function bindDealControls() {
    bindDateSearch();
    pagination = document.createElement("nav");
    pagination.className = "deal-pagination";
    pagination.setAttribute("aria-label", "Dealpagina’s");
    pagination.hidden = true;
    grid.after(pagination);
    grid.setAttribute("tabindex", "-1");
    pagination.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-page]");
      if (!button || button.disabled) return;
      currentPage = Number(button.dataset.page);
      renderDeals();
      grid.focus({ preventScroll: true });
      document.getElementById("deals")?.scrollIntoView({ block: "start" });
    });
    chips.forEach((chip) => chip.addEventListener("click", () => {
      activeFilter = chip.dataset.filter || "all";
      currentPage = 1;
      updateActiveChip();
      renderDeals();
    }));

    document.querySelectorAll("[data-filter-link]").forEach((link) => link.addEventListener("click", () => {
      activeFilter = link.dataset.filterLink || "all";
      currentPage = 1;
      const select = document.getElementById("search-category");
      if (select) select.value = activeFilter;
      updateActiveChip();
      renderDeals();
    }));

    document.getElementById("deal-search")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const arrival = document.getElementById("search-checkin");
      const departure = document.getElementById("search-checkout");
      const error = searchDateError(arrival.value, departure.value, localToday());
      departure.setCustomValidity(error);
      if (error) { departure.reportValidity(); return; }
      searchStay = arrival.value ? {checkin: arrival.value, checkout: departure.value} : null;
      activeFilter = document.getElementById("search-category")?.value || "all";
      locationQuery = document.getElementById("search-location")?.value.trim().toLocaleLowerCase("nl") || "";
      currentPage = 1;
      updateActiveChip();
      renderDeals();
      document.getElementById("deals")?.scrollIntoView({ behavior: "smooth" });
    });
  }

  function bindPreviewControls() {
    document.getElementById("newsletter")?.addEventListener("submit", (event) => {
      event.preventDefault();
      showToast("Bedankt! Dit formulier wordt later aan de e-mailflow gekoppeld.");
      event.currentTarget.reset();
    });
    document.querySelectorAll('.round-action, button.account-action').forEach((control) => control.addEventListener("click", (event) => {
      event.preventDefault();
      showToast("Previewfunctie — deze koppelen we later aan je account.");
    }));
  }

  function restoreCatalog() {
    try {
      const cached = JSON.parse(localStorage.getItem(catalogKey));
      const now = Date.now();
      if (!cached || !Number.isFinite(cached.at) || cached.at > now ||
          now - cached.at >= catalogLifetime || !Array.isArray(cached.items)) return;
      const today = new Intl.DateTimeFormat("sv-SE", {timeZone:"Europe/Amsterdam"}).format(now);
      deals = cached.items.filter(deal => isPublicDeal(deal) &&
        (!deal.travel_period_end || String(deal.travel_period_end).slice(0,10) >= today) &&
        (!deal.display_stay?.checkin || deal.display_stay.checkin >= today));
      if (!deals.length) return;
      previewUntil = cached.at + catalogLifetime;
      renderDeals();
    } catch {
      previewUntil = 0;
      deals = [];
    }
  }

  function saveCatalog() {
    try {
      const at = Date.now();
      localStorage.setItem(catalogKey, JSON.stringify({at, items:deals}));
      lastSavedAt = at;
    } catch { /* The live listing also works when storage is unavailable. */ }
  }

  async function loadDeals() {
    if (dealsLoading) return;
    clearTimeout(dealsTimer);
    if (document.hidden) return;
    dealsLoading = true;
    lastCatalogFetch = Date.now();
    try {
      const response = await fetch(CONFIG.dealsEndpoint, { method: "GET", mode: "cors", credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(30000), headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`Xano gaf status ${response.status}.`);
      const data = await response.json();
      deals = resolveDeals(data).filter(isPublicDeal);
      // Timestamps alone must not rebuild cards or steal keyboard focus.
      const snapshot = JSON.stringify(deals, (key,value) => /^(availability_checked_at|availability_valid_until|updated_at|last_synced_at)$/.test(key) ? undefined : value);
      previewUntil = 0;
      if (snapshot !== dealsSnapshot || Date.now() - lastSavedAt > 60000) saveCatalog();
      if (snapshot !== dealsSnapshot) {
        updateDealStructuredData(deals);
        renderDeals();
        dealsSnapshot = snapshot;
      }
    } catch (error) {
      console.error("SeasonDeals public deals failed:", error);
      if (previewUntil && Date.now() < previewUntil) {
        setMessage("Je ziet het laatst geladen aanbod. We controleren de actuele deals opnieuw.", "info");
      } else if (dealsSnapshot === null) {
        previewUntil = 0;
        deals = [];
        grid.innerHTML = "";
        pagination.hidden = true;
        setMessage("De deals konden niet worden geladen. We proberen het automatisch opnieuw.", "error");
      } else if (deals.some(d => d.source === 'provider_sync' && d.price_is_current === true)) {
        deals = deals.map(d => d.source === 'provider_sync' ? {...d,price_is_current:false,booking_enabled:false} : d);
        dealsSnapshot = '';
        updateDealStructuredData(deals);
        renderDeals();
      }
    } finally {
      dealsLoading = false;
      dealsTimer = setTimeout(loadDeals, catalogRefreshInterval);
    }
  }

  function resolveDeals(data) {
    const candidates = [data, data?.items, data?.deals, data?.records, data?.data, data?.data?.items, data?.result, data?.result?.items];
    const items = candidates.find(Array.isArray);
    // A server error can arrive as HTTP 200; it is not an empty catalogue.
    if (!items || data?.error || data?.success === false ||
        items.some(item => !item || typeof item !== "object" || Array.isArray(item))) {
      throw new Error("De server gaf geen geldige deallijst terug.");
    }
    return items;
  }

  function isPublicDeal(deal) {
    const status = String(deal?.status || "").toLowerCase();
    const deleted = deal?.deleted_at;
    return (status === "active" || deal?.is_active === true) && (deleted === 0 || deleted === null || deleted === undefined);
  }

  function renderDeals() {
    const filtered = deals.filter((deal) => {
      const categoryMatch = activeFilter === "all" || getCategory(deal) === activeFilter;
      const haystack = [deal.title, deal.hotel_name, deal.city, displayCity(deal.city || deal.hotel?.city), deal.country, deal.hotel?.name, deal.hotel?.city].filter(Boolean).join(" ").toLocaleLowerCase("nl");
      return categoryMatch && (!locationQuery || haystack.includes(locationQuery)) && matchesSearchStay(deal, searchStay);
    }).sort((a, b) => {
      // Sort the whole selection before pagination; unpriced offers come last.
      const priceA = a.stay_policy?.enabled && a.stay_policy.mode !== 'fixed-options' ? Infinity : getPositiveNumber(a.deal_price, a.price) || Infinity;
      const priceB = b.stay_policy?.enabled && b.stay_policy.mode !== 'fixed-options' ? Infinity : getPositiveNumber(b.deal_price, b.price) || Infinity;
      return priceA - priceB || String(a.id).localeCompare(String(b.id), "en", { numeric: true });
    });

    grid.innerHTML = "";
    const pageCount = Math.ceil(filtered.length / DEALS_PER_PAGE);
    currentPage = Math.max(1, Math.min(currentPage, pageCount));
    renderPagination(pageCount);
    if (!filtered.length) {
      setMessage(deals.length ? "Geen deals gevonden voor deze selectie. Kies andere datums of wis de datums om meer deals te bekijken." : "Er staan momenteel geen actieve deals online.", "empty");
      return;
    }

    setMessage("");
    const start = (currentPage - 1) * DEALS_PER_PAGE;
    filtered.slice(start, start + DEALS_PER_PAGE).forEach((deal) => {
      const card=createDealCard(deal);grid.appendChild(card);
      if(!previewUntil && deal.source==='provider_sync' && deal.stay_policy?.enabled===true && deal.stay_policy.mode!=='fixed-options') fillCardQuote(card,deal);
    });
  }

  function renderPagination(pageCount) {
    pagination.hidden = pageCount <= 1;
    pagination.innerHTML = "";
    if (pageCount <= 1) return;
    const addButton = (page, label, disabled = false) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.page = page;
      button.textContent = label;
      button.disabled = disabled;
      if (label === String(page)) {
        button.setAttribute("aria-label", `Pagina ${page}`);
        if (page === currentPage) button.setAttribute("aria-current", "page");
      }
      pagination.appendChild(button);
    };
    addButton(currentPage - 1, "← Vorige", currentPage === 1);
    for (let page = 1; page <= pageCount; page++) {
      if (page === 1 || page === pageCount || Math.abs(page - currentPage) <= 1) {
        addButton(page, String(page));
      } else if (page === currentPage - 2 || page === currentPage + 2) {
        const gap = document.createElement("span");
        gap.textContent = "…";
        pagination.appendChild(gap);
      }
    }
    addButton(currentPage + 1, "Volgende →", currentPage === pageCount);
  }

  function cardDates(deal, stay) {
    if (!stay || deal.stay_policy?.mode !== 'fixed-options' || !deal.stay_policy.enabled || !matchesSearchStay(deal, stay)) return deal;
    const same = deal.display_stay?.checkin === stay.checkin && deal.display_stay.checkout === stay.checkout;
    return {...deal, display_stay:stay, deal_price:same ? deal.deal_price : null,
      price:same ? deal.price : null, original_price:null, selectedDates:true};
  }

  function createDealCard(deal) {
    deal = cardDates(deal, searchStay);
    const fixedDates=deal.stay_policy?.enabled===true&&deal.stay_policy.mode==='fixed-options';
    const flexible = deal.source === "provider_sync" && deal.stay_policy?.enabled === true&&!fixedDates;
    const category = getCategory(deal);
    const title = text(category === "hotel" ? deal.hotel_name || deal.hotel?.name || deal.title || deal.name : deal.title || deal.name, "SeasonDeals deal");
    const image = getImage(deal);
    const price = getPositiveNumber(deal.deal_price, deal.price);
    const originalPrice = getNumber(deal.original_price);
    const checking = deal.source === "provider_sync" && !flexible && deal.price_is_current !== true;
    const discount = !checking && !flexible && originalPrice && price < originalPrice ? Math.round((1 - price / originalPrice) * 100) : 0;
    const remaining = getRemaining(deal);
    const features = getFeatures(deal).slice(0, 4);
    const city = displayCity(deal.city || deal.hotel?.city);
    const hotel = text(deal.hotel_name || deal.hotel?.name, "SeasonDeals partner");
    const rating = getNumber(deal.review_score ?? deal.hotel?.review_score);
    const reviews = getNumber(deal.review_count ?? deal.hotel?.review_count);
    const detailUrl = typeof deal.seo_url === "string" && /^\/deals\/[a-z0-9-]+$/.test(deal.seo_url) ? deal.seo_url : `${CONFIG.dealPage}?id=${encodeURIComponent(deal.id)}&view=inventory-v2`;
    const card = document.createElement("a");
    card.className = "deal-card";
    card.href = deal.selectedDates ? detailUrl + (detailUrl.includes('?') ? '&' : '?') +
      new URLSearchParams({checkin:deal.display_stay.checkin,checkout:deal.display_stay.checkout}) : detailUrl;
    card.target = "_self";
    card.ariaLabel = `Bekijk deal: ${title}`;
    card.dataset.category = category;
    card.innerHTML = `
      <div class="deal-image">
        ${image ? `<img src="${escapeAttribute(image)}" alt="${escapeAttribute(title)}" loading="lazy">` : `<div class="deal-image-placeholder"><span>SeasonDeals</span><small>Hot offers, cool prices</small></div>`}
        ${discount ? `<span class="discount">-${discount}%</span>` : ""}
        ${fixedDates?'<span class="stock-badge">Kies jouw verblijf</span>':flexible ? '<span class="stock-badge">Wordt gecontroleerd</span>' : deal.source === "provider_sync" ? `<span class="stock-badge">${checking ? "Bekijk beschikbaarheid" : "Beschikbaar"}</span>` : remaining !== null ? `<span class="stock-badge${remaining <= 5 ? " is-low" : ""}">${remaining === 0 ? "Uitverkocht" : `Nog ${formatNumber(remaining)} beschikbaar`}</span>` : ""}
      </div>
      <div class="deal-card-body">
        <span class="deal-type">${escapeHtml(formatCategory(category))}${city ? ` · ${escapeHtml(city)}` : ""}</span>
        <h3>${escapeHtml(title)}</h3>
        ${title !== hotel ? `<div class="deal-partner">${escapeHtml(hotel)}</div>` : ""}
        ${fixedDates ? `<p class="deal-partner">${escapeHtml(fixedCardSummary(deal))}</p>` : ""}
        ${rating > 0 ? `<div class="rating"><span>★</span> ${escapeHtml(formatDecimal(rating))}${reviews > 0 ? ` · ${escapeHtml(formatNumber(reviews))} beoordelingen` : ""}</div>` : ""}
        ${!fixedDates && deal.source === "provider_sync" && ([33,52].includes(Number(deal.id)) || flexible) ? '<p class="deal-partner">Kies zelf je aankomst- en vertrekdatum</p>' : ""}
        <ul>${features.length ? features.map((feature) => `<li>✓ ${escapeHtml(feature)}</li>`).join("") : `<li>Bekijk de deal voor alle details</li>`}</ul>
        <div class="price-row"><span>${!checking && !flexible && originalPrice > price ? `<del>${escapeHtml(formatCurrency(originalPrice))}</del>` : ""}<strong>${fixedDates?(price?`${deal.selectedDates ? "" : "Vanaf "}${escapeHtml(formatCurrency(price))}`:(deal.selectedDates?"Bekijk prijs":"Bekijk prijzen")):flexible ? "Prijs ophalen…" : `Prijs ${escapeHtml(formatCurrency(price))}`}</strong><small>${fixedDates&&deal.display_stay?escapeHtml(new Intl.DateTimeFormat("nl-NL",{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(deal.display_stay.checkin))+" – "+new Intl.DateTimeFormat("nl-NL",{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(deal.display_stay.checkout))+" · 2 personen"):flexible ? "Controleer prijs en beschikbaarheid" : remaining === null ? "Bekijk de actuele beschikbaarheid" : `Actuele voorraad: ${formatNumber(remaining)}`}</small></span><div class="deal-card-cta">Bekijk deal →</div></div>
      </div>`;
    if (previewUntil) {
      card.querySelector(".stock-badge")?.remove();
      card.querySelector(".discount")?.remove();
      card.querySelector(".price-row del")?.remove();
      // A catalogue card is an advertised starting price, not a live reservation.
      // Keep its normal presentation while the listing refreshes in the background.
      card.querySelector(".price-row strong").textContent = price && !flexible
        ? (fixedDates ? "Vanaf " : "Prijs ") + formatCurrency(price) : "Bekijk prijzen";
      if (!fixedDates) card.querySelector(".price-row small").textContent = "Bekijk prijs en voorwaarden bij de deal";
    }
    return card;
  }

  function fixedCardSummary(deal) {
    const policy = deal.stay_policy, options = policy.options || [];
    const nights = [...new Set(options.map(o => (Date.parse(o.checkout) - Date.parse(o.checkin)) / 86400000).filter(n => Number.isInteger(n) && n > 0))].sort((a, b) => a - b);
    const guests = getNumber(policy.guests ?? deal.max_guests);
    const parts = [];
    if (nights.length) parts.push(nights.length === 1 ? `${nights[0]} ${nights[0] === 1 ? 'nacht' : 'nachten'}` : `${nights[0]}–${nights.at(-1)} nachten`);
    if (guests > 0) parts.push(`${guests} ${guests === 1 ? 'persoon' : 'personen'}`);
    if (options.length) parts.push(`${options.length === 4 ? 'Vier' : options.length} ${options.length === 1 ? 'weekend' : 'weekenden'} om uit te kiezen`);
    if (deal.includes_breakfast) parts.push('Ontbijt inbegrepen');
    return parts.join(' · ');
  }

  function cardStayCandidates(policy) {
    const valid=s=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s));
    if(!policy?.enabled || !valid(policy.start) || !valid(policy.end) || !Number.isInteger(policy.min_nights) || !Number.isInteger(policy.max_nights) || policy.min_nights<1 || policy.max_nights>30)return [];
    const today=new Date().toISOString().slice(0,10),start=policy.start>today?policy.start:today;
    const choices=[];
    // Bounded sample, not a claim that every date has been searched.
    for(let n=policy.min_nights;n<=policy.max_nights && choices.length<3;n++){
      const end=new Date(Date.parse(start)+n*86400000).toISOString().slice(0,10);
      if(end<=policy.end)choices.push({checkin:start,checkout:end,guests:policy.guests});
    }
    return choices;
  }

  function validCardQuote(r,id,stay,now=Date.now()) {
    return r?.status==='available' && r.deal_id===id && r.checkin===stay.checkin && r.checkout===stay.checkout && r.guests===stay.guests && r.nights===(Date.parse(stay.checkout)-Date.parse(stay.checkin))/86400000 && r.currency==='EUR' && r.can_book===false && Number.isFinite(r.checked_at) && r.checked_at<=now+5000 && Number.isFinite(r.valid_until) && r.valid_until>now && r.valid_until>r.checked_at && r.valid_until-r.checked_at<=60000 && Array.isArray(r.options) && r.options.length>0 && r.options.every(o=>Number.isFinite(o.price)&&o.price>0&&typeof o.room==='string'&&typeof o.board==='string'&&typeof o.cancellation==='string');
  }

  async function getCardQuote(deal) {
    const requestedStay = searchStay ? {...searchStay, guests:deal.stay_policy.guests} : null;
    const key=JSON.stringify([deal.id,deal.stay_policy,requestedStay]);
    const cached=cardQuotes.get(key);
    if(cached && cached.until>Date.now())return cached.promise;
    const entry={until:Date.now()+60000};
    entry.promise=(async()=>{
      for(const stay of (requestedStay ? [requestedStay] : cardStayCandidates(deal.stay_policy))){
        const response=await fetch(CONFIG.dealsEndpoint.replace(/\/deals$/, '/supplier/production/stay-options'),{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({deal_id:Number(deal.id),stay}),signal:AbortSignal.timeout(25000)});
        if(!response.ok)throw Error('Prijscontrole niet gelukt');
        const r=await response.json();
        if(validCardQuote(r,Number(deal.id),stay)){
          entry.until=r.valid_until;
          return {...r,price:Math.min(...r.options.map(o=>o.price))};
        }
        if(r?.deal_id!==Number(deal.id)||r.checkin!==stay.checkin||r.checkout!==stay.checkout||r.status!=='unavailable')throw Error('Geen bevestigde prijs');
      }
      return null;
    })().catch(()=>null);
    cardQuotes.set(key,entry);
    return entry.promise;
  }

  async function fillCardQuote(card,deal) {
    const badge=card.querySelector('.stock-badge'),price=card.querySelector('.price-row strong'),caption=card.querySelector('.price-row small');
    const reset=()=>{badge.textContent='Controleer beschikbaarheid';price.textContent='Bekijk prijs';caption.textContent='Kies je datums bij de deal';};
    const quote=await getCardQuote(deal);
    if(!card.isConnected)return;
    if(!quote || quote.valid_until<=Date.now()){reset();return;}
    badge.textContent='Beschikbaar';price.textContent=`Prijs ${formatCurrency(quote.price)}`;
    const day=s=>new Intl.DateTimeFormat(CONFIG.locale,{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'));
    caption.textContent=`${quote.nights} ${quote.nights===1?'nacht':'nachten'} · ${quote.guests} personen · ${day(quote.checkin)}–${day(quote.checkout)}`;
    // Expired quotes are never left behind as a current price or stock claim.
    setTimeout(()=>{if(card.isConnected)reset();},Math.max(0,quote.valid_until-Date.now()));
  }

  function getCategory(deal) {
    const raw = [deal.category_slug, deal.category?.slug, deal.category?.name, deal.category, deal.deal_type, deal.package_type, deal.type].filter((value) => typeof value === "string").join(" ").toLowerCase();
    if (/wellness|spa|sauna/.test(raw)) return "wellness";
    if (/massage|beauty|behandeling/.test(raw)) return "massage";
    if (/ticket|event|concert|festival/.test(raw)) return "tickets";
    if (/attract|uitje|park|museum|activiteit/.test(raw)) return "attraction";
    return "hotel";
  }

  function getImage(deal) {
    const first = deal.images?.[0];
    return deal.external_image_urls?.[0] || deal.image_url || deal.image?.url || (typeof first === "string" ? first : first?.url) || deal.cover_image?.url || "";
  }

  function getFeatures(deal) {
    const features = [];
    // Use structured offer facts for every card, including future imports.
    // Supplier occupancy is the quoted party; partner max_guests is capacity.
    if (getCategory(deal) === "hotel") {
      const nights = getNumber(deal.minimum_nights);
      const guests = getNumber(deal.max_guests);
      const stay = [];
      if(deal.stay_policy?.mode==='fixed-options') { /* Stay facts are shown directly below the hotel name. */ }
      else if (deal.source === "provider_sync" && deal.stay_policy?.enabled === true) stay.push(`${deal.stay_policy.min_nights}–${deal.stay_policy.max_nights} nachten naar keuze`);
      else if (Number.isInteger(nights) && nights > 0) stay.push(`${deal.source === "provider_sync" ? "" : "Vanaf "}${nights} ${nights === 1 ? "overnachting" : "overnachtingen"}`);
      if (deal.stay_policy?.mode !== 'fixed-options' && Number.isInteger(guests) && guests > 0) stay.push(`${deal.source === "provider_sync" ? "Voor" : "Tot"} ${guests} ${guests === 1 ? "persoon" : "personen"}`);
      if (stay.length) features.push(stay.join(" · "));
      if (typeof deal.room_type === "string" && deal.room_type.trim()) features.push(deal.room_type.trim());
    }
    if (deal.includes_breakfast && deal.stay_policy?.mode !== 'fixed-options') features.push("Ontbijt inbegrepen");
    if (deal.includes_wifi) features.push("Wifi inbegrepen");
    if (deal.includes_parking) features.push("Parkeren inbegrepen");
    if (deal.includes_late_checkout) features.push("Late check-out");
    if (deal.includes_welcome_drink) features.push("Welkomstdrankje");
    return features;
  }

  function getRemaining(deal) {
    if (deal.source === "provider_sync") return null;
    const direct = getNumber(deal.remaining_inventory ?? deal.available_quantity ?? deal.inventory);
    if (direct !== null) return Math.max(0, direct);
    return null;
  }

  function updateActiveChip() {
    chips.forEach((chip) => chip.classList.toggle("is-active", chip.dataset.filter === activeFilter));
  }

  function setMessage(value, type = "") {
    if (!message) return;
    message.textContent = value;
    message.className = `deals-message${value ? " is-visible" : ""}${type ? ` is-${type}` : ""}`;
  }

  function getNumber(value) { const number = typeof value === "string" ? Number(value.replace(",", ".")) : value; return Number.isFinite(number) ? number : null; }
  function getPositiveNumber(...values) { for (const value of values) { const result = getNumber(value); if (result !== null && result > 0) return result; } return 0; }
  function formatNumber(value) { return new Intl.NumberFormat(CONFIG.locale, { maximumFractionDigits: 0 }).format(value || 0); }
  function formatDecimal(value) { return new Intl.NumberFormat(CONFIG.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value || 0); }
  function formatCurrency(value) { return new Intl.NumberFormat(CONFIG.locale, { style: "currency", currency: CONFIG.currency, maximumFractionDigits: 2 }).format(value || 0); }
  function formatCategory(value) { return ({ hotel: "Hotel", wellness: "Wellness", massage: "Massage", tickets: "Tickets", attraction: "Attractie" })[value] || "Deal"; }
  function text(value, fallback) { return value === null || value === undefined || String(value).trim() === "" ? fallback : String(value); }
  function displayCity(value) { const city = text(value, "").trim(); return /^the hague$/i.test(city) ? "Den Haag" : city; }
  function escapeHtml(value) { return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;"); }
  function escapeAttribute(value) { return escapeHtml(value).replace(/`/g, "&#096;"); }

  function showToast(value) {
    const toast = document.getElementById("preview-toast");
    if (!toast) return;
    toast.textContent = value;
    toast.classList.add("is-visible");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("is-visible"), 3500);
  }
})();
