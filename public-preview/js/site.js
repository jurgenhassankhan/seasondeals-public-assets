(() => {
  "use strict";

  // SD-DEALTEKST-20261227. Display labels only. The supplier's room value stays intact.
  const roomNames = new Map(Object.entries({
    'double':'Tweepersoonskamer', 'double room':'Tweepersoonskamer',
    'twin room':'Kamer met twee aparte bedden', 'double or twin room':'Kamer met een tweepersoonsbed of twee aparte bedden',
    'twin and double room':'Kamer van het type Twin and Double',
    'king room':'Kamer met kingsize bed', 'queen room':'Kamer met queensize bed',
    'king suite':'Suite met kingsize bed', 'triple room':'Driepersoonskamer',
    'quadruple room':'Vierpersoonskamer', 'family room':'Familiekamer', 'family suite':'Familiesuite',
    'single room':'Eenpersoonskamer', 'apartment':'Appartement', 'one-bedroom apartment':'Appartement met één slaapkamer',
    'two-bedroom apartment':'Appartement met twee slaapkamers', '1 king bed':'Eén kingsize bed','1 queen bed':'Eén queensize bed',
    'standard 1 king bed':'Standaardkamer met kingsize bed', 'twin standard':'Standaardkamer met twee aparte bedden',
    'twin comfort':'Comfortkamer met twee aparte bedden', 'twin deluxe':'Deluxe kamer met twee aparte bedden',
    'twin deluxe room':'Deluxe kamer met twee aparte bedden', 'room superior':'Superior kamer',
    'double deluxe two beds':'Deluxe tweepersoonskamer met twee bedden',
    'double room - accommodation only':'Tweepersoonskamer zonder maaltijden',
    'standard double room':'Tweepersoonskamer (standaard)', 'comfort double room':'Tweepersoonskamer (comfort)', 'comfort plus double with balcony':'Comfort Plus kamer voor twee met balkon',
    'comfort room':'Comfortkamer', 'comfort twin room':'Comfortkamer met twee aparte bedden',
    'small comfort twin room':'Kleine comfortkamer met twee aparte bedden',
    'double room with shower - attic':'Tweepersoonskamer op zolder met douche',
    'double room, accessible (1 queen bed)':'Toegankelijke tweepersoonskamer met een queensize bed',
    'standard room, accessible for disabled guests - 2 single beds':'Toegankelijke standaardkamer met twee aparte bedden',
    'dune room (no pets allowed)':'Duinkamer (geen huisdieren toegestaan)',
    'studio 1 double bed and 1 twin bed':'Studio met een tweepersoonsbed en een eenpersoonsbed',
    'studio - split level':'Studio met twee niveaus', 'studio queen suite - disability access':'Toegankelijke studiosuite met queensize bed',
    'superior room, newly renovated with 1 double bed':'Pas gerenoveerde superior kamer met een tweepersoonsbed',
    'superior room with shower and balcony double or twin':'Superior kamer met douche en balkon, met een tweepersoonsbed of twee aparte bedden',
    'superior king or twin room':'Superior kamer met een kingsize bed of twee aparte bedden',
    'twin room with bunk beds and private bathroom':'Tweepersoonskamer met stapelbedden en eigen badkamer',
    'deluxe double with twin size bed':'Deluxe tweepersoonskamer met een eenpersoonsbed',
    'deluxe queen room with two queen beds':'Deluxe kamer met twee queensize bedden',
    'junior suite - 1 king bed':'Junior suite met een kingsize bed',
    'duplex junior suite':'Junior suite op twee verdiepingen', 'city double xl':'City XL kamer voor twee',
    'roomy':'Roomy', 'junior suite amazon':'Junior suite Amazon', 'comfort suite - backpack':'Comfortsuite – Backpack',
    'suite':'Suite', 'junior suite':'Junior suite', 'studio':'Studio', 'room':'Kamer'
  }));
  const roomExtras = new Map(Object.entries({
    '1 king bed':'met één kingsize bed','1 double bed':'met één tweepersoonsbed',
    '2 single beds':'met twee aparte bedden','2 twin beds':'met twee aparte bedden',
    '1 queen bed':'met één queensize bed','with balcony':'met balkon','with bath':'met bad','with shower and window':'met douche en raam',
    'with spa access':'met toegang tot de spa','with private bathroom':'met eigen badkamer',
    'with bathroom':'met badkamer','with air conditioner':'met airconditioning',
    'with sofa bed':'met slaapbank','with terrace':'met terras','with shower':'met douche',
    'with garden view':'met uitzicht op de tuin','with canal view':'met uitzicht op de gracht',
    'with harbor view':'met uitzicht op de haven','with city view':'met uitzicht op de stad',
    'with sea view':'met uitzicht op zee','with lake view':'met uitzicht op het meer',
    '(outdoor view)':'met uitzicht naar buiten','(garden view)':'met uitzicht op de tuin',
    '(city view)':'met uitzicht op de stad','(umami room)':'(Umami)','(hostel)':'(hostel)',
    '- disability access':'(toegankelijk voor mensen met een beperking)',
    '- non-smoking':'(rookvrij)','- annex':'in het bijgebouw'
  }));
  const roomClasses = new Map(Object.entries({
    standard:'Standaard',comfort:'Comfort',deluxe:'Deluxe',basic:'Eenvoudige',cozy:'Knusse',comfortable:'Comfortabele',
    large:'Grote',small:'Kleine','extra small':'Extra kleine',luxury:'Luxe',medium:'Middelgrote',compact:'Compacte',
    classic:'Klassieke',superior:'Superior',economy:'Economy',budget:'Budget',lifestyle:'Lifestyle',executive:'Executive'
  }));
  function roomLabel(value) {
    const raw = String(value || '').trim();
    let key = raw.toLowerCase().replace(/\s+/g,' ').replace(/\s*\(/g,' (').trim();
    const extras = [];
    // Only translate complete room names. Preserve unknown qualifications and proper names.
    while (!roomNames.has(key)) {
      const suffix = Array.from(roomExtras.keys()).find(s => key.endsWith(' '+s));
      if (!suffix) break;
      extras.unshift(roomExtras.get(suffix));
      key = key.slice(0,-suffix.length).trim();
    }
    let label = roomNames.get(key);
    if (!label) {
      const prefix = Array.from(roomClasses.keys()).find(s => key.startsWith(s+' '));
      const base = prefix && roomNames.get(key.slice(prefix.length+1));
      if (!base) return raw;
      const join = ['standard','comfort','budget'].includes(prefix) && /^(Kamer|Suite|Studio|Tweepersoonskamer)/.test(base);
      label = roomClasses.get(prefix)+(join?'':' ')+base[0].toLowerCase()+base.slice(1);
    }
    for (const extra of extras) {
      label += extra.startsWith('met ') && label.includes(' met ') ? ' en '+extra.slice(4) : ' '+extra;
    }
    return label;
  }
  window.SeasonDealsRoomLabel = roomLabel;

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

  const weekendCatalog=grid?setupWeekendtip():()=>{};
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
    setMeta("twitter:description", "Zorgvuldig gekozen uitjes voor twee, met oog voor kwaliteit en prijs.");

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

// SD-WEEKENDTIP-20261224. Public reads never carry an admin token.
function weekendData() {
  const base='https://xgrq-dkge-tace.n7e.xano.io/api:seasondeals-public';
  async function read(path,body) {
    const response=await fetch(base+path,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(20000),
      ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
    if(!response.ok)throw Error('Geen gegevens ontvangen.');
    return response.json();
  }
  const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Amsterdam'});
  const validDay=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
  const nights=t=>(Date.parse(t.checkout)-Date.parse(t.checkin))/86400000;
  const same=(a,b)=>a.checkin===b.checkin&&a.checkout===b.checkout;
  const money=n=>'€'+n.toLocaleString('nl-NL',{minimumFractionDigits:2,maximumFractionDigits:2});
  function stays(d) {
    const p=d?.stay_policy;
    if(d?.source!=='provider_sync'||d.status!=='active'||d.is_active===false||d.deleted_at||
       !p?.enabled||p.mode!=='fixed-options'||p.guests!==2||!Array.isArray(p.options))return [];
    const now=today();
    return p.options.filter(o=>validDay(o?.checkin)&&validDay(o.checkout)&&o.checkin>=now&&nights(o)>0)
      .sort((a,b)=>a.checkin.localeCompare(b.checkin)||a.checkout.localeCompare(b.checkout));
  }
  function photos(d) {
    return (Array.isArray(d.images)?d.images:[]).slice(0,5).map((src,i)=>({src,i}))
      .filter(p=>typeof p.src==='string'&&/^https:\/\/static\.cupid\.travel\/[a-z0-9._/-]+$/i.test(p.src));
  }
  function dates(t) {
    const a=new Date(t.checkin), b=new Date(t.checkout), day=(d,opt)=>d.toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',timeZone:'UTC',...opt}).replace(/\./g,'');
    const start=day(a,t.checkin.slice(0,7)===t.checkout.slice(0,7)?{}:{month:'short',...(t.checkin.slice(0,4)!==t.checkout.slice(0,4)?{year:'numeric'}:{})});
    return start[0].toUpperCase()+start.slice(1)+' – '+day(b,{month:'long',year:'numeric'});
  }
  async function quote(t) {
    const r=await read('/supplier/production/stay-options',{deal_id:t.deal_id,stay:{checkin:t.checkin,checkout:t.checkout,guests:2,calendar:true}});
    const now=Date.now(),o=r?.options?.[0],checked=r?.price_checked_at??r?.checked_at;
    if(r?.status!=='available'||r.deal_id!==t.deal_id||!same(r,t)||r.nights!==nights(t)||r.guests!==2||
       r.currency!=='EUR'||r.can_book!==false||!Number.isFinite(r.valid_until)||!Number.isFinite(r.checked_at)||
       !Number.isFinite(checked)||checked>now+5000||checked<now-300000||r.checked_at>now+5000||
       r.valid_until<=now+1000||r.valid_until<=r.checked_at||r.valid_until-r.checked_at>60000||
       !Array.isArray(r.options)||!Number.isFinite(o?.price)||o.price<=0||
       ![o.board,o.cancellation,o.room].every(s=>typeof s==='string'&&s.trim())||
       !Array.isArray(o.local_fees)||o.local_fees.some(f=>f?.currency!=='EUR'||!Number.isFinite(f.amount)||f.amount<0))return null;
    const local=o.local_fees.reduce((sum,f)=>sum+Math.round(f.amount*100),0)/100;
    return {price:o.price,local,board:o.board,cancellation:o.cancellation,until:Math.min(r.valid_until,checked+300000)};
  }
  return {read,stays,same,dates,money,quote,photos,nights};
}

function setupWeekendtip(){
  const target=document.querySelector('#deals .section-heading'),bar=document.querySelector('.announcement');
  if(!target||location.pathname!=='/')return ()=>{};
  const api=weekendData(), css=document.createElement('style');
  css.textContent=`#deals.has-weekendtip{padding-top:38px}
#weekendtip{--orange:#f8660b;margin:0 auto 54px;border-radius:22px;display:grid;grid-template-columns:53fr 47fr;overflow:hidden;background:white;box-shadow:0 12px 40px #04282110,0 0 0 1px #04282108;color:var(--green);font:500 14px/1.5 var(--sans);scroll-margin-top:24px}
#weekendtip svg{fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;width:20px;height:20px;flex-shrink:0}
.wt-gallery{isolation:isolate;position:relative;overflow:hidden;background:#d6c6b7;touch-action:pan-y}
.wt-gallery img{position:absolute;width:100%;height:100%;inset:0;object-fit:cover;will-change:opacity,transform;opacity:0}
.wt-gallery img:first-child{opacity:1}.wt-gallery img:nth-child(2){object-position:50% 45%}
.wt-gallery:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(0deg,#0219108c,transparent 24%);z-index:3}
.wt-tag{position:absolute;z-index:4;left:24px;top:24px;display:flex;align-items:center;gap:8px;padding:10px 16px 10px 13px;background:#fffdf9;border-radius:40px;font-weight:800;font-size:13px;letter-spacing:-.02em;box-shadow:0 4px 14px #22160014}
#weekendtip .wt-tag svg{color:var(--orange);width:22px;height:22px;stroke-width:2.1}
.wt-controls{position:absolute;z-index:4;bottom:20px;left:26px;right:22px;display:flex;align-items:center;justify-content:space-between}
.wt-bars,.wt-round{display:flex;gap:6px;align-items:center}.wt-controls button{border:0;background:none;color:white;cursor:pointer;padding:0;display:grid;place-items:center}
.wt-bars button{height:40px;width:42px;position:relative}.wt-bars button:before,.wt-bars span{position:absolute;left:0;content:"";background:#ffffff6b;width:100%;height:3px;border-radius:4px;overflow:hidden}.wt-bars span{background:white;transform-origin:left}
.wt-round button{border:1px solid #ffffff80;border-radius:50%;height:38px;width:38px;background:#1024204d;transition:.2s}
.wt-round button:hover{background:#042821bd}#weekendtip #wt-pause svg{height:17px;width:17px}
.wt-body{padding:clamp(25px,2.7vw,39px) clamp(28px,3.15vw,46px) 30px}
.wt-place,.wt-place>span,.wt-place strong,.wt-hotel,.wt-line,.wt-order,.wt-amount{display:flex;align-items:center}
.wt-place,.wt-order{justify-content:space-between}
.wt-place>span{gap:7px;letter-spacing:1.7px;font-size:11px;font-weight:800;text-transform:uppercase}
#weekendtip .wt-place>span svg{width:17px;height:17px;color:var(--orange);stroke-width:2.3}
.wt-place strong{gap:5px;font-weight:750;background:var(--green);color:white;line-height:1;border-radius:9px;padding:8px 11px;font-size:14px}
#weekendtip .wt-place strong svg{color:#ffab65;fill:currentColor;width:14px;height:14px}
#weekendtip h2{color:var(--green);font:700 clamp(38px,3.7vw,54px)/.99 var(--serif);letter-spacing:-.034em;margin:12px 0 14px}
.wt-hotel{font-size:17px;font-weight:750;letter-spacing:-.02em;gap:9px;margin-bottom:16px}
.wt-hotel span{color:var(--orange);font:14px Arial,sans-serif;letter-spacing:1px}
.wt-line{gap:11px;margin:9px 0;color:#354f47;line-height:1.5;font-size:14px}
#weekendtip .wt-line svg{color:#1e6858;width:18px;height:18px;stroke-width:1.85}
.wt-line i{border-radius:100%;width:3px;height:3px;background:#72847e}
.wt-order{gap:14px;margin-top:24px;padding-top:21px;border-top:1px solid #e8e4dd}
.wt-label{font-size:12px;color:#496059;font-weight:600}
.wt-amount{color:var(--green);font-size:clamp(32px,3vw,44px);font-weight:800;letter-spacing:-.052em;line-height:1.16;gap:11px;align-items:baseline;margin-top:3px;white-space:nowrap}
.wt-amount span{font-size:13px;font-weight:500;letter-spacing:0;color:#53645f}
#weekendtip #wt-deal{height:54px;font-size:14px;padding:0 22px;gap:16px;border-radius:12px;box-shadow:0 7px 16px #f8660b22;white-space:nowrap}
.wt-note{font-size:11px;color:#65746f;margin-top:7px}
@media(min-width:861px) and (max-width:1120px){#weekendtip{grid-template-columns:47fr 53fr}.wt-body{padding:23px}.wt-amount span{font-size:11px}#weekendtip #wt-deal{padding:0 13px;gap:8px;font-size:12px}.wt-amount{gap:6px;font-size:30px}}
@media(max-width:860px){#weekendtip{display:block;border-radius:18px;margin-bottom:36px}.wt-gallery{height:clamp(215px,61vw,360px)}#deals.has-weekendtip{padding-top:24px}.wt-body{padding:22px}.wt-tag{top:16px;left:16px;font-size:12px;padding:8px 13px 8px 11px}.wt-controls{bottom:11px;left:17px;right:14px}.wt-bars button{width:26px}.wt-round button{width:34px;height:34px}.wt-place>span{font-size:10px;letter-spacing:1.4px}.wt-place strong{font-size:13px;padding:7px 10px}.wt-hotel{font-size:16px;margin-bottom:13px}.wt-line{gap:8px;font-size:13px}.wt-order{margin-top:17px;padding-top:15px}}
@media(max-width:560px){#deals.has-weekendtip{padding-left:16px;padding-right:16px}.wt-body{padding:18px 19px 21px}#weekendtip h2{font-size:clamp(27px,8.85vw,42px);margin:10px 0 11px;line-height:1}.wt-line{margin:8px 0;font-size:clamp(11px,3.14vw,14px)}.wt-gallery{height:clamp(188px,55vw,290px)}.wt-order{display:block}.wt-amount{font-size:35px;justify-content:space-between;margin-top:0}.wt-amount span{font-size:13px}.wt-note{font-size:10.5px;margin-top:11px;text-align:center}#weekendtip #wt-deal{width:100%;height:49px;margin-top:13px}.wt-label{font-size:11px}#weekendtip .wt-line svg{width:16px;height:16px}.wt-hotel span{font-size:12px}.wt-place>span{font-size:9.5px}}
@media(max-width:355px){.wt-body{padding:16px 13px}.wt-controls{left:12px;right:10px}.wt-line{gap:5px}.wt-bars button{width:20px}.wt-line i{display:none}}
.announcement a.wt-short{display:flex!important;align-items:center;gap:6px;color:#ffb484;font-size:12px;line-height:20px;letter-spacing:0;font-weight:700;white-space:nowrap}
.wt-short svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
@media(min-width:781px){.announcement a.wt-short{border-left:1px solid #ffffff36;padding-left:23px}}
@media(max-width:780px){.announcement a.wt-short{margin-left:auto}.announcement.has-weekendtip{gap:6px}}
@media(min-width:561px){#weekendtip #wt-deal{letter-spacing:.065em;font-size:13px;padding:0 20px;gap:13px}}
@media(min-width:861px) and (max-width:1220px){#weekendtip #wt-deal{padding:0 12px;gap:9px;font-size:12px}.wt-amount{gap:7px}.wt-amount span{font-size:12px}}
#deals.has-weekendtip #sd-roessle{margin-top:20px}
#weekendtip h2{overflow-wrap:anywhere}#weekendtip .wt-order,#weekendtip .wt-hotel{flex-wrap:wrap}#weekendtip .wt-line{flex-wrap:wrap}#weekendtip #wt-deal{text-decoration:none}#weekendtip .wt-body{min-width:0}#weekendtip .wt-amount{flex-wrap:wrap}#weekendtip .wt-line i{flex-shrink:0}`;
  const shortcut=document.createElement('a');
  shortcut.className='wt-short';shortcut.href='#weekendtip';
  shortcut.innerHTML='Weekendtip <svg viewBox="0 0 24 24"><path d="M12 4v15m-6-6 6 6 6-6"/></svg>';
  let root,dispose,signature,shown,expiry=0,timer,deadline,busy=false,list=null,first=true;
  const clear=()=>{
    clearTimeout(deadline);dispose?.();dispose=null;root?.remove();shortcut.remove();css.remove();
    target.parentElement.classList.remove('has-weekendtip');bar?.classList.remove('has-weekendtip');
    root=null;signature=null;shown=null;expiry=0;
  };
  function animate(gallery,photos){
    const pause=gallery.querySelector('#wt-pause'),bars=[...gallery.querySelectorAll('.wt-bars span')],sun=gallery.querySelector('.wt-tag svg');
    if(photos.length<2){gallery.querySelector('.wt-controls').remove();return;}
    const motion=matchMedia('(prefers-reduced-motion: reduce)'),count=photos.length;
    let elapsed=1050,prev=0,paused=motion.matches,inView=false,down=null,raf;
    const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>x*x*(3-2*x);
    function draw(){
      const t=elapsed/1000%(4*count),i=Math.floor(t/4),u=t%4,fade=smooth(clamp(u/.92));
      photos.forEach((img,k)=>{
        const age=(t-4*k+4*count)%(4*count),active=i===k,old=age>=4&&age<5;
        img.style.zIndex=active?2:1;
        img.style.opacity=active?fade:old?1:0;
        const progress=clamp(age/5);
        img.style.transform='scale('+(k===1?1.09-.085*progress:1+.095*progress)+')';
        bars[k].style.transform='scaleX('+(active?u/4:k<i?1:0)+')';
      });
      sun.style.transform='scale('+(1+.1*Math.sin(t*Math.PI/2))+') translateY('+(-1.3*Math.sin(t*Math.PI/2))+'px)';
    }
    function frame(now){elapsed+=Math.min(60,now-prev);prev=now;draw();raf=requestAnimationFrame(frame);}
    function sync(){
      cancelAnimationFrame(raf);prev=performance.now();
      if(inView&&!paused&&!document.hidden)raf=requestAnimationFrame(frame);
      pause.setAttribute('aria-label',paused?'Afspelen':'Pauzeren');
      pause.innerHTML='<svg viewBox="0 0 24 24">'+(paused?'<path fill="currentColor" d="M7 5 19 12 7 19Z"/>':'<path d="M9 6v12m6-12v12" stroke-width="3.2"/>')+'</svg>';
    }
    function go(d){elapsed=((Math.floor(elapsed/4000)+d+count)%count)*4000+960;draw();}
    pause.onclick=()=>{paused=!paused;sync();};
    gallery.querySelector('#wt-prev').onclick=()=>go(-1);
    gallery.querySelector('#wt-next').onclick=()=>go(1);
    bars.forEach((e,i)=>e.parentNode.onclick=()=>go(i-Math.floor(elapsed/4000)%count));
    gallery.onpointerdown=e=>{down=e.clientX;};
    gallery.onpointerup=e=>{if(down!==null&&Math.abs(e.clientX-down)>38)go(e.clientX<down?1:-1);down=null;};
    gallery.onpointercancel=()=>{down=null;};
    const observer=new IntersectionObserver(e=>{inView=e[0].isIntersecting;sync();},{threshold:.22});
    const change=()=>{paused=motion.matches;sync();};
    observer.observe(gallery);motion.addEventListener('change',change);document.addEventListener('visibilitychange',sync);
    draw();sync();
    return ()=>{observer.disconnect();cancelAnimationFrame(raf);motion.removeEventListener('change',change);document.removeEventListener('visibilitychange',sync);};
  }
  function show(t,d,q){
    const name=d.hotel_name||d.title, zilt=d.id===229,city=displayCity(d.city);
    const images=api.photos(d).sort((a,b)=>Number(b.i===t.photo)-Number(a.i===t.photo)).slice(0,zilt?2:3);
    if(!images.length)return clear();
    if(zilt)images.push({src:'https://images.unsplash.com/photo-1783179658994-710878cec3c4?w=1400&q=85&fit=crop&fm=jpg',alt:'Avond aan de Westerschelde in Zeeland'});
    const key=JSON.stringify([t,images,name,city,d.review_score,d.star_rating,d.seo_url]);
    if(key!==signature){
      clear();
      const template=document.createElement('template');
      template.innerHTML=`<article aria-label="Weekendtip van SeasonDeals" id="weekendtip">
<div aria-label="Foto’s" class="wt-gallery" role="region">



<div class="wt-tag"><svg viewbox="0 0 24 24"><g class="wt-rays"><path d="M12 2v3M5 5l2.2 2.2M2 12h3M19 12h3M16.8 7.2 19 5"></path></g><path d="M6.5 16a5.9 5.9 0 0 1 11 0M2 16h20M6 20h12"></path></svg>Weekendtip</div>
<div class="wt-controls"><div class="wt-bars"></div><div class="wt-round"><button aria-label="Vorige foto" id="wt-prev"><svg viewbox="0 0 24 24"><path d="m15 6-6 6 6 6"></path></svg></button><button aria-label="Pauzeren" id="wt-pause"><svg viewbox="0 0 24 24"><path d="M9 6v12m6-12v12" stroke-width="3.2"></path></svg></button><button aria-label="Volgende foto" id="wt-next"><svg viewbox="0 0 24 24"><path d="m9 6 6 6-6 6"></path></svg></button></div></div>
</div>
<div class="wt-body">
<div class="wt-place"><span><svg viewbox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"></path><circle cx="12" cy="10" r="2.7"></circle></svg></span><strong><svg viewbox="0 0 24 24"><path d="m12 2 3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1Z"></path></svg></strong></div>
<h2></h2>
<div class="wt-hotel"><span></span></div>
<div class="wt-line"><svg viewbox="0 0 24 24"><rect height="16" rx="3" width="18" x="3" y="5"></rect><path d="M7.5 3v4m9-4v4M3 10h18m-13 5h2"></path></svg></div>
<div class="wt-line"><svg viewbox="0 0 24 24"><path d="M3 8h13v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zm13 1h2a3.3 3.3 0 0 1 0 6.6h-2M2 22h17M6 2v2m4-2v2m4-2v2"></path></svg>Ontbijt voor twee inbegrepen</div>
<div class="wt-line"><svg viewbox="0 0 24 24"><circle cx="12" cy="12" r="9.3"></circle><path d="m7.8 12 3 3 5.8-6.1"></path></svg></div>
<div class="wt-order"><div><div class="wt-label">Online voor 2 personen</div><div class="wt-amount"></div></div><a class="button button-primary" id="wt-deal">Bekijk deze deal <svg viewbox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7"></path></svg></a></div>
<div class="wt-note"></div>
</div>
</article>
`;
      root=template.content.firstElementChild;
      const el=s=>root.querySelector(s), gallery=el('.wt-gallery');
      gallery.setAttribute('aria-label','Foto’s van '+name+(zilt?' en de Zeeuwse kust':''));
      const photos=images.map(({src,alt},i)=>{
        const img=new Image();img.alt=alt||name+' · foto '+(i+1);img.referrerPolicy='no-referrer';
        img.onerror=()=>{img.onerror=null;const other=images.find(x=>x.src!==src);if(other)img.src=other.src;};
        img.src=src;
        const b=document.createElement('button');b.setAttribute('aria-label',img.alt);b.append(document.createElement('span'));el('.wt-bars').append(b);
        return img;
      });
      gallery.prepend(...photos);
      el('.wt-place>span').append(zilt?'Vlissingen, Zeeland':city);
      const score=Number(d.review_score),stars=Number(d.star_rating);
      if(score>0&&score<=10){
        const label=score.toFixed(1).replace('.',',');
        el('.wt-place strong').append(label);el('.wt-place strong').setAttribute('aria-label','Beoordeling '+label);
      }else el('.wt-place strong').remove();
      el('h2').textContent=t.headline;
      if(t.headline==='Samen uitwaaien aan de Zeeuwse kust?')el('h2').replaceChildren('Samen uitwaaien aan',document.createElement('br'),'de Zeeuwse kust?');
      el('.wt-hotel').prepend(name+' ');
      if(Number.isInteger(stars)&&stars>0&&stars<=5){
        el('.wt-hotel span').textContent='★'.repeat(stars);el('.wt-hotel span').setAttribute('aria-label',stars+' sterren');
      }else el('.wt-hotel span').remove();
      const n=api.nights(t);
      el('.wt-line').append(api.dates(t),document.createElement('i'),n+(n===1?' nacht':' nachten'));
      const path=/^\/deals\/[a-z0-9-]+$/.test(d.seo_url)?d.seo_url:'/dea?id='+d.id;
      el('#wt-deal').href=path+(path.includes('?')?'&':'?')+new URLSearchParams({checkin:t.checkin,checkout:t.checkout});
      document.head.append(css);target.before(root);bar?.append(shortcut);
      target.parentElement.classList.add('has-weekendtip');bar?.classList.add('has-weekendtip');
      dispose=animate(gallery,photos);signature=key;shown=JSON.stringify(t);
      if(first&&location.hash==='#weekendtip')root.scrollIntoView({block:'center'});
      first=false;
    }
    const [,meal,policy]=root.querySelectorAll('.wt-line');
    const included=/^(breakfast included|bed (and|&) breakfast|ontbijt inbegrepen)$/i.test(q.board.trim());
    meal.hidden=!included;meal.style.display=included?'':'none';
    const match=q.cancellation.match(/^Bij annulering vóór (\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) \(GMT\) krijg je het volledige betaalde bedrag terug/);
    const until=match?Date.parse(match[1]+'T'+match[2]+'Z'):0;
    let label=/^(niet[- ]restitueerbaar|non[- ]refundable)/i.test(q.cancellation)?'Geen geld terug bij annulering':'Bekijk bij de deal hoe je kunt annuleren';
    if(until> Date.now()+60000){
      const date=new Date(until), zone={timeZone:'Europe/Amsterdam'};
      label='Gratis annuleren vóór '+date.toLocaleDateString('nl-NL',{...zone,day:'numeric',month:'long'})+', '+date.toLocaleTimeString('nl-NL',{...zone,hour:'2-digit',minute:'2-digit'}).replace(':','.')+' uur (NL)';
    }
    policy.replaceChildren(policy.querySelector('svg'),label);
    const pp=document.createElement('span');pp.textContent=api.money(Math.round(q.price*50)/100)+' p.p.';
    root.querySelector('.wt-amount').replaceChildren(api.money(q.price),pp);
    root.querySelector('.wt-note').textContent=q.local>0?'Ter plaatse '+api.money(q.local)+' · Totaal voor twee '+api.money(q.price+q.local):'Eventuele lokale kosten betaal je bij het hotel.';
    expiry=q.until;
    clearTimeout(deadline);deadline=setTimeout(clear,Math.max(0,expiry-Date.now()));
  }
  const browsing=()=>currentPage===1&&!locationQuery&&!searchStay&&activeFilter==='all';
  async function update(){
    if(busy||document.hidden||!list||!browsing())return;
    clearTimeout(timer);busy=true;
    const current=list;
    try{
      const t=await api.read('/weekendtip');
      const d=current.find(x=>x.id===t?.deal_id);
      if(t?.enabled!==true||typeof t.headline!=='string'||!t.headline.trim()||!api.stays(d).some(o=>api.same(o,t)))return clear();
      if(root&&shown!==JSON.stringify(t))clear();
      const q=await api.quote(t);
      if(!q||!browsing()||current!==list||!list||q.until<=Date.now())return clear();
      show(t,d,q);
    }catch{clear();}
    finally{
      busy=false;
      if(list&&browsing()&&!document.hidden)timer=setTimeout(update,current!==list?0:expiry?Math.max(10000,expiry-Date.now()-9000):60000);
    }
  }
  document.addEventListener('visibilitychange',()=>{
    if(expiry<=Date.now())clear();
    if(!document.hidden&&Date.now()-lastCatalogFetch<catalogRefreshInterval&&(!expiry||expiry-Date.now()<12000))update();
  });
  return items=>{
    const changed=items!==undefined;
    if(changed)list=items;
    if(!list||!browsing()){clearTimeout(timer);clear();}
    else if(changed||!root)update();
  };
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
      weekendCatalog(deals);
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
      weekendCatalog(null);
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
    weekendCatalog();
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
    if (options.length) parts.push(options.length === 1 ? '1 vaste datum' : `Keuze uit ${options.length} datums`);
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
      if (typeof deal.room_type === "string" && deal.room_type.trim()) features.push(roomLabel(deal.room_type));
    }
    if (deal.includes_breakfast && deal.stay_policy?.mode !== 'fixed-options') features.push("Ontbijt inbegrepen");
    if (deal.includes_wifi) features.push("Wifi inbegrepen");
    if (deal.includes_parking) features.push("Parkeren inbegrepen");
    if (deal.includes_late_checkout) features.push("Later uitchecken");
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

/* SD-VERTROUWEN-20261226. Presentation only, separate from search, rates and checkout. */
(() => {
  "use strict";
  function presentSeasonDeals() {
    // Webflow embeds a static footer on the homepage and replaces it on some other pages.
    for (const node of document.querySelectorAll("footer.site-footer .footer-top span")) {
      if (node.textContent.trim() === "Ma–vr · 09:00–17:30") node.textContent = "Ma t/m zo · 09:00–17:30";
    }
    const route = location.pathname.replace(/\/$/, "");
    const search = route === "" && document.querySelector("main .search-wrap");
    const intro = route === "/over-ons" && document.querySelector("main .content-intro");
    if ((!search && !intro) || document.getElementById("sd-service-style")) return;

    const style = document.createElement("style");
    style.id = "sd-service-style";
    style.textContent = `
      #sd-service {background:var(--cream);padding:30px 0 0;color:var(--green)}
      #sd-service ul {display:grid;grid-template-columns:repeat(4,1fr);max-width:1280px;padding:0 40px;margin:0 auto;list-style:none}
      #sd-service li {display:flex;gap:13px;align-items:center;justify-content:center;margin:0;padding:4px 12px;border-left:1px solid #dcd9ce;text-align:left}
      #sd-service li:first-child {border:0}
      #sd-service svg {width:26px;height:26px;flex:none;fill:none;stroke:#135d4d;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
      #sd-service b {display:block;font:700 13px/1.35 var(--sans);letter-spacing:-.02em;color:var(--green)}
      #sd-service small {display:block;font:500 12px/1.4 var(--sans);color:#51665f;margin-top:4px}
      #sd-service a {color:inherit;text-decoration:none}
      #sd-service a:hover {text-decoration:underline}
      .sd-our-story {display:grid;grid-template-columns:1.02fr 1fr;gap:7%;align-items:center;max-width:1280px;margin:0 auto;padding:83px 40px;text-align:left}
      .content-card .sd-our-story {padding:0 0 38px;border-bottom:1px solid var(--line);gap:5%}
      .sd-our-story img {width:100%;height:382px;object-fit:cover;border-radius:22px;display:block}
      .sd-our-story h2 {margin:10px 0 0;font:700 clamp(38px,3.55vw,52px)/1.02 var(--serif);letter-spacing:-.032em;color:var(--green)}
      .sd-our-story p {margin:17px 0 0;font:500 15px/1.75 var(--sans);color:#50665f}
      .sd-our-story a {display:inline-block;margin-top:22px;color:#0e5748;font:700 14px/1.5 var(--sans);text-decoration:underline;text-underline-offset:4px}
      @media(max-width:1020px) {
        #sd-service ul {grid-template-columns:1fr 1fr;gap:20px 14px}
        #sd-service li {border:0;justify-content:flex-start;padding:0}
      }
      @media(max-width:860px) {
        .sd-our-story,.content-card .sd-our-story {grid-template-columns:1fr;gap:28px}
        .sd-our-story {padding:45px 20px}
        .sd-our-story img {height:clamp(212px,44vw,290px)}
        .sd-our-story p {font-size:14px}
      }
      @media(max-width:600px) {
        #sd-service {padding-top:24px}
        #sd-service ul {padding:0 16px;column-gap:11px}
        #sd-service li {gap:8px}
        #sd-service svg {width:21px;height:21px}
        #sd-service b {font-size:11px}
        #sd-service small {font-size:10.5px;margin-top:3px}
      }
      @media(max-width:370px) {
        #sd-service ul {padding:0 10px;column-gap:7px}
        #sd-service li {gap:5px}
        #sd-service svg {width:17px}
        #sd-service b {font-size:10px}
        #sd-service small {font-size:9.5px}
      }`;
    document.head.append(style);
    if (search) {
      const icon = path => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
      search.insertAdjacentHTML("afterend", `<section id="sd-service" aria-label="Boeken bij SeasonDeals">
        <ul role="list">
          <li>${icon("M12 2C15 4 18 5 21 5V11C21 16 17 20 12 22C7 20 3 16 3 11V5Q7 5 12 2ZM8 12L11 15L16 9")}<span><b>Veilig betalen</b><small>Beveiligd via Stripe</small></span></li>
          <li>${icon("M3 13V11A9 9 0 0 1 21 11V16Q21 21 15 21H12M3 12H7V18H5Q3 18 3 16ZM21 12H17V18H20")}<a href="/veelgestelde-vragen#contact"><b>Hulp in het Nederlands</b><small>Ma t/m zo · 09.00 – 17.30</small></a></li>
          <li>${icon("M6 5H18Q21 5 21 8V18Q21 21 18 21H6Q3 21 3 18V8Q3 5 6 5M8 3V7M16 3V7M3 10H21M9 15L11 17L15 13")}<span><b>Actuele prijs</b><small>Controle vóór je betaalt</small></span></li>
          <li>${icon("M5 5H19Q22 5 22 8V16Q22 19 19 19H5Q2 19 2 16V8Q2 5 5 5M3 7L12 13L21 7")}<span><b>Bevestiging per mail</b><small>Na akkoord van het hotel</small></span></li>
        </ul>
      </section>`);
    }

    const story = document.createElement("section");
    story.className = "sd-our-story";
    story.setAttribute("aria-labelledby", "sd-story-title");
    story.innerHTML = `
      <img src="https://images.unsplash.com/photo-1783179658994-710878cec3c4?w=1400&amp;q=85&amp;fit=crop&amp;fm=jpg" alt="De avond valt aan de Zeeuwse kust" loading="${intro ? "eager" : "lazy"}" decoding="async">
      <div>
        <span class="kicker orange">${intro ? "Waarom we begonnen" : "Over SeasonDeals"}</span>
        <h2 id="sd-story-title">Een nachtje weg dat bij jullie past.</h2>
        <p>Een hotel aan zee waar je na het ontbijt zo het strand op loopt. Of een kamer in de stad, op loopafstand van dat ene restaurant. Juist die details maken een nachtje weg bijzonder.</p>
        <p>Daarom kiezen we onze uitjes voor twee met zorg. We kijken naar de kwaliteit van het verblijf en wat je voor je geld krijgt. Je ziet vooraf wat is inbegrepen en welke kosten je eventueel nog ter plaatse betaalt.</p>
        ${intro ? '<p><strong>Team SeasonDeals</strong></p>' : '<a href="/over-ons">Maak kennis met SeasonDeals →</a>'}
      </div>`;
    if (intro) intro.replaceWith(story);
    else document.querySelector("main .membership-section")?.before(story);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", presentSeasonDeals, { once: true });
  else presentSeasonDeals();
})();
