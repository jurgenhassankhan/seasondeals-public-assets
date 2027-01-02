(() => {
  "use strict";
  // SD-DEALTEKST-20261227. Format only at the point of display, never mutate an offer.
  const roomText = value => typeof window.SeasonDealsRoomLabel === 'function'
    ? window.SeasonDealsRoomLabel(value) : String(value || '');
  const meals = new Map(Object.entries({
    'breakfast included':'Inclusief ontbijt','bed and breakfast':'Inclusief ontbijt','bed & breakfast':'Inclusief ontbijt',
    'breakfast':'Inclusief ontbijt','bi':'Inclusief ontbijt','bb':'Inclusief ontbijt','ontbijt inbegrepen':'Inclusief ontbijt',
    'room only':'Zonder maaltijden','ro':'Zonder maaltijden','no meals':'Zonder maaltijden','accommodation only':'Zonder maaltijden',
    'breakfast not included':'Ontbijt niet inbegrepen','without breakfast':'Zonder ontbijt',
    'half board':'Halfpension','full board':'Volpension','all inclusive':'All-inclusive',
    'continental breakfast':'Continentaal ontbijt','breakfast buffet':'Ontbijtbuffet','buffet breakfast':'Ontbijtbuffet'
  }));
  function mealText(value) {
    const raw = String(value || '').trim();
    return meals.get(raw.toLowerCase()) || raw;
  }
  const facilityNames = new Map(Object.entries({
    'wifi available':'Wifi','wifi':'Wifi','wi-fi':'Wifi','parking':'Parkeren','paid':'Tegen betaling',
    'accessible parking':'Gehandicaptenparkeerplaats','parking garage':'Parkeergarage',
    'wheelchair accessible parking':'Rolstoeltoegankelijke parkeerplaats',
    'wheelchair-accessible van parking':'Parkeerplaats voor een rolstoelbus',
    'self parking':'Zelf parkeren','self parking (surcharge)':'Zelf parkeren tegen betaling',
    'private parking':'Privéparkeerplaats','street parking':'Parkeren op straat',
    'covered parking':'Overdekte parkeerplaats','secured parking':'Beveiligde parkeerplaats',
    'valet parking':'Het hotel parkeert je auto','bicycle parking available':'Fietsenstalling',
    'welcome drink':'Welkomstdrankje','late check-out':'Later uitchecken',
    'beschikbaar; kosten niet bevestigd':'Beschikbaar. Vraag het hotel naar de kosten.',
    'volgens het geselecteerde tarief':'Bij deze kamer','bezetting van de aangeboden kamer':'Aantal gasten per kamer',
    'het aangeboden kamertype':'Jouw kamer','keuze uit vaste verblijven':'Beschikbare datums',
    'kies hieronder jouw verblijf':'Kies een datum uit de lijst','vrije datumkeuze':'Kies je eigen datums'
  }));
  function facilityText(value) {
    const raw = String(value || '').trim();
    return facilityNames.get(raw.toLowerCase()) || raw
      .replace(/if available|subject to availability/gi,'afhankelijk van beschikbaarheid')
      .replace(/on request|upon request/gi,'op aanvraag')
      .replace(/surcharge/gi,'toeslag');
  }
  function dealAmenityDetail(label, detail) {
    const parts = String(detail || '').split(' · ').map(facilityText);
    const set = new Set(parts.filter(t => t && t.toLowerCase() !== String(label).toLowerCase()));
    if (set.has('Tegen betaling')) set.delete('Parkeren tegen betaling');
    if (set.has('Zelf parkeren tegen betaling')) set.delete('Tegen betaling');
    return Array.from(set).join(' · ');
  }
  const exactNoRefund = 'Niet-restitueerbaar. Bij annulering of niet verschijnen krijg je geen geld terug. Dit geldt voor het volledige online betaalde bedrag bij SeasonDeals.';
  const refundTail = ' De bedragen gelden voor de totale boeking bij SeasonDeals. Bij volledige restitutie krijg je het volledige betaalde bedrag terug; bij gedeeltelijke restitutie hetzelfde restitutiepercentage over je betaalde bedrag. Zonder restitutierecht vindt geen terugbetaling plaats. Heb je recht op terugbetaling? Dan verwerken wij het terug te betalen bedrag binnen 14 dagen na bevestiging van je annulering, via de oorspronkelijke betaalmethode.';
  const cutoffPattern = /^Bij annulering vóór (\d{4}-\d\d-\d\d \d\d:\d\d:\d\d) \(GMT\) krijg je het volledige betaalde bedrag terug \(€ ((?:\d{1,3}(?:\.\d{3})+|\d+),\d\d)\)\./;
  const stepPattern = /^ Vanaf (\d{4}-\d\d-\d\d \d\d:\d\d:\d\d) \(GMT\): € ((?:\d{1,3}(?:\.\d{3})+|\d+),\d\d) terugbetaling; € ((?:\d{1,3}(?:\.\d{3})+|\d+),\d\d) annuleringskosten\./;
  function localDeadline(stamp) {
    const iso = stamp.replace(' ','T')+'Z';
    const date = new Date(iso);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,19) !== iso.slice(0,19)) return null;
    const zone = {timeZone:'Europe/Amsterdam'};
    const day = date.toLocaleDateString('nl-NL',{...zone,day:'numeric',month:'long',year:'numeric'});
    const clock = date.toLocaleTimeString('nl-NL',{...zone,hour:'2-digit',minute:'2-digit',
      ...(stamp.endsWith(':00') ? {} : {second:'2-digit'})}).replaceAll(':','.');
    // During the autumn clock change 02:xx occurs twice.
    const repeated = [-3600000,3600000].some(offset =>
      new Date(date.getTime()+offset).toLocaleString('nl-NL',zone) === date.toLocaleString('nl-NL',zone));
    const which = repeated ? (date.getUTCHours()===0 ? 'Nederlandse zomertijd' : 'Nederlandse wintertijd') : 'Nederlandse tijd';
    return day+' om '+clock+' uur ('+which+')';
  }
  // SD-TRUST-20261228. Only highlight a verified full refund for this exact price.
  let lastPolicy, lastPolicyText;
  function stayCancellation(o, now=Date.now()) {
    const raw=String(o.cancellation||'').trim();
    if (!raw) return '';
    if (raw!==lastPolicy) { lastPolicyText=cancellationText(raw); lastPolicy=raw; }
    const match=raw.match(cutoffPattern), text=lastPolicyText;
    const cutoff=match?Date.parse(match[1].replace(' ','T')+'Z'):0;
    const complete=match && raw!==text && text.startsWith('Gratis annuleren vóór ') &&
      Number(match[2].replace(/[.,]/g,''))===Math.round(o.price*100);
    const free=complete && cutoff>now;
    const noRefund=raw===exactNoRefund || /^(niet[- ]restitueerbaar|non[- ]refundable)\.?$/i.test(raw);
    const lines=text.split('\n');
    const expired=complete && !free;
    const title=free?'Gratis annuleren':noRefund?'Niet terugbetaalbaar':expired?'Gratis annuleren is verlopen':'Annuleringsvoorwaarden';
    const detail=free?lines[0].split('. Dan krijg je')[0].replace(/^Gratis annuleren vóór /,'Vóór ').replace(' (Nederlandse tijd)','')+'.'
        :noRefund?'Bij annulering krijg je geen geld terug.':'';
    const body=expired?lines.slice(1).join('\n'):complete||!match?text:raw;
    return `<details class="sd-stay-terms" data-policy="${free?'free':noRefund?'nonrefundable':'other'}"${free||noRefund?'':' open'}>
      <summary><span><b>${escapeHtml(title)}</b>${escapeHtml(detail)}<u class="more">Alle voorwaarden</u><u class="less">Voorwaarden sluiten</u></span>
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85"><path d="M6 9l6 6 6-6"/></svg></summary>
      <div class="body">${formatText(body)}</div></details>`;
  }
  function cancellationText(value) {
    const raw = String(value || '').trim();
    if (raw === exactNoRefund) return 'Annuleer je of kom je niet opdagen? Dan krijg je niets terug van het bedrag dat je online hebt betaald.';
    if (/^(?:niet[- ]restitueerbaar|non[- ]refundable)\.?$/i.test(raw)) return 'Bij annulering krijg je geen geld terug.';
    const start = raw.match(cutoffPattern);
    if (!start || !raw.endsWith(refundTail)) return raw;
    const cents = v => Number(v.replace(/[.,]/g,''));
    const total = cents(start[2]);
    if (!Number.isSafeInteger(total) || total <= 0) return raw;
    let rest = raw.slice(start[0].length,-refundTail.length);
    const rows = [];
    // Only shorten a complete recognised policy. Never guess at missing deadlines or amounts.
    while (rest) {
      const row = rest.match(stepPattern);
      if (!row || (rows.length ? row[1] <= rows.at(-1)[1] : row[1] !== start[1])) return raw;
      if (cents(row[2])+cents(row[3]) !== total) return raw;
      try { row.local = localDeadline(row[1]); } catch { return raw; }
      if (!row.local) return raw;
      rows.push(row);
      rest = rest.slice(row[0].length);
    }
    if (!rows.length) return raw;
    const lines = ['Gratis annuleren vóór '+rows[0].local+'. Dan krijg je € '+start[2]+' terug.'];
    for (const row of rows) {
      const when = rows.length===1 ? 'Bij annulering vanaf die tijd' : 'Vanaf '+row.local;
      lines.push(when + (cents(row[2])===0 ? ' krijg je niets terug.' :
        ' krijg je € '+row[2]+' terug en betaal je € '+row[3]+' annuleringskosten.'));
    }
    lines.push('We verwerken je terugbetaling via dezelfde betaalmethode binnen 14 dagen na bevestiging van je annulering.');
    return lines.join('\n');
  }
  function feeText(value) {
    const raw = String(value || '').trim();
    if (/^(city tax|tourist tax|tourism tax|toeristenbelasting)$/i.test(raw)) return 'Toeristenbelasting';
    if (/^other taxes and fees$/i.test(raw)) return 'Overige belastingen en toeslagen';
    if (/^mandatory tax$/i.test(raw)) return 'Verplichte belasting';
    if (/^resort fee$/i.test(raw)) return 'Resorttoeslag';
    return raw;
  }

  // Short outing ideas, not promises about hotel facilities, distances or extras.
  const outings = new Map(Object.entries({
    Vlissingen:'Wandel over de boulevard en kijk hoe de schepen voorbijvaren. Zin om samen te eten? Kies een restaurant op het Bellamypark.',
    Middelburg:'Dwaal door de straatjes rond de Lange Jan en strijk neer op de Markt voor een drankje.',
    Goes:'Loop langs de stadshaven en kies een plekje op de Grote Markt om samen te lunchen.',
    Zandvoort:'Waai uit op het strand en sluit je dag af met een drankje aan zee.',
    'Egmond aan Zee':'Maak een strandwandeling en loop op de terugweg langs de vuurtoren.',
    Noordwijk:'Trek de duinen in of ga voor een lange wandeling langs de vloedlijn.',
    Renesse:'Fiets door de duinen en neem de tijd voor een lange strandwandeling.',
    Oostkapelle:'Wissel een wandeling door het bos af met een middag op het strand.',
    Amsterdam:'Wandel langs de grachten en drink koffie in een van de kleine cafés in de Jordaan.',
    Rotterdam:'Kijk uit over de Maas vanaf de Erasmusbrug of proef iets nieuws in de Markthal.',
    'Den Haag':'Begin je dag tussen de winkels van de Haagse binnenstad en waai daarna uit in Scheveningen.',
    Utrecht:'Volg de Oudegracht langs de werfkelders en kies een tafeltje aan het water.',
    Delft:'Wandel langs de grachten en drink koffie op de Markt, tussen het stadhuis en de Nieuwe Kerk.',
    Alkmaar:'Verken de straatjes rond het Waagplein en wandel langs de grachten.',
    Zaandam:'Maak een uitstapje naar de Zaanse Schans en wandel langs de molens aan de Zaan.',
    Breda:'Begin op de Grote Markt en wandel via het Begijnhof naar het Valkenbergpark.',
    Haarlem:'Snuffel in de winkels van de Gouden Straatjes of wandel langs het Spaarne.',
    Groningen:'Ontdek de hofjes van de binnenstad en sluit de dag af op de Grote Markt.',
    Leeuwarden:'Volg de grachten door de binnenstad en ga op zoek naar de scheve Oldehove.',
    Leiden:'Loop langs de singels en neem een kijkje op de Burcht voor uitzicht over de stad.',
    Gouda:'Bekijk het oude stadhuis op de Markt en proef een verse stroopwafel.',
    Dordrecht:'Wandel langs de historische havens en kijk bij het Groothoofd uit over het water.',
    Deventer:'Speur naar boeken in de binnenstad en wandel daarna langs de IJssel.',
    Zwolle:'Dwaal door de straatjes rond de Sassenpoort en ontdek de winkels in de binnenstad.',
    Arnhem:'Wandel door Park Sonsbeek of ga op zoek naar kleine winkels in het Modekwartier.',
    Nijmegen:'Loop via de Grote Markt naar de Waalkade en kijk uit over de rivier.',
    Apeldoorn:'Kies voor een dag in de bossen van de Veluwe of plan een bezoek aan Paleis Het Loo.',
    'Den Bosch':'Wandel door de binnenstad en maak tijd voor een Bossche bol bij de koffie.',
    Eindhoven:'Ontdek de oude fabrieksgebouwen en de creatieve winkels op Strijp-S.',
    Tilburg:'Verken de Spoorzone en zoek een plek om samen te eten aan de Piushaven.',
    Valkenburg:'Wandel langs de Geul en ontdek de straatjes onder de kasteelruïne.',
    Roermond:'Combineer een middag winkelen met een wandeling langs de Maas.',
    Veere:'Wandel langs de haven en kijk vanaf de kade uit over het Veerse Meer.',
    Giethoorn:'Volg de paadjes langs de grachten en steek de kleine bruggetjes over.',
    Harderwijk:'Loop door de oude stadspoort naar de boulevard en geniet van het uitzicht over het water.',
    Amersfoort:'Ontdek de Koppelpoort en wandel langs de grachten naar het hart van de stad.',
    Almere:'Ontdek de moderne architectuur in het centrum en wandel langs het Weerwater.',
    Enschede:'Start op de Oude Markt en verken de cafés en winkels in de straten eromheen.',
    Hoorn:'Wandel langs de oude haven en kijk uit over het Markermeer.',
    'Bergen op Zoom':'Verken de pleinen van de binnenstad en wandel langs het Markiezenhof.'
  }));
  function stayCopy(item, policy, city, hotel) {
    const together = policy.guests === 2;
    const heading = city ? (together ? 'Samen naar ' : 'Op pad in ')+city : 'Even ertussenuit';
    const group = together ? 'met z’n tweeën' : policy.guests === 1 ? 'alleen' : 'met '+policy.guests+' personen';
    const trip = String(item.country).toLowerCase()==='nl' && outings.get(city);
    const opening = trip || (together ? 'Samen uit eten en daarna nog een wandeling maken? Blijf een nachtje slapen en neem de volgende ochtend de tijd voor elkaar.' : 'Ga op je eigen tempo op pad en blijf na een dag vol ontdekkingen lekker overnachten.');
    const board = mealText(item.board);
    if (Number(item.id)===281 && together && policy.mode==='fixed-options' && board==='Inclusief ontbijt') {
      const topic=new URLSearchParams(window.location.search).get('onderdeel');
      if (topic==='datums') return {
        heading:'Welke nacht past bij jullie?',
        opening:'Kies bij Beschikbare verblijven een nacht voor twee. Je ziet per datum welk bedrag je online betaalt. Ook doordeweeks kun je hier samen overnachten.',
        stay:'Met de knop Andere datums en prijzen ga je naar de beschikbare nachten. Bekijk bij Jouw verblijf de kamer, het ontbijt, de annuleringsvoorwaarden en eventuele kosten bij het hotel.'
      };
      if (topic==='ontbijt') return {
        heading:'Ontbijten bij Café Jakarta',
        opening:'Na een nacht aan het IJ schuif je samen aan bij Café Jakarta. Voor de nacht van 22 op 23 januari 2027 is het ontbijt voor twee bij deze deal inbegrepen.',
        stay:'Kies je een andere nacht? Bij Jouw verblijf zie je of het ontbijt bij de gekozen kamer hoort. Lunch, diner en drankjes in de skybar betaal je apart.'
      };
      if (topic==='voorzieningen') return {
        heading:'Van de binnentuin naar de skybar',
        opening:'Wandel door de tropische binnentuin of neem een duik in het verwarmde zwembad. Voor een drankje met uitzicht kun je terecht bij skybar Malabar.',
        stay:'Hotel Jakarta heeft een eigen parkeergarage. Parkeren, drankjes in de skybar en wellnessbehandelingen betaal je apart. Bekijk bij Jouw verblijf wat er bij jouw kamer hoort.'
      };
      if (topic==='vragen') return {
        heading:'Veelgestelde vragen over je verblijf',
        opening:'Geldt de prijs voor twee? Ja, je ziet het online bedrag voor één nacht voor twee personen. Eventuele kosten bij het hotel staan apart bij Jouw verblijf.',
        stay:'Kan ik annuleren? Bekijk de voorwaarden bij de gekozen nacht voordat je betaalt. Wanneer ontvang ik mijn voucher? Na betaling en bevestiging door het hotel krijg je de voucher en boekingsbevestiging per e-mail.'
      };
      if (topic==='wellness') return {
        heading:'Zwemmen met uitzicht op het IJ',
        opening:'Vanuit het verwarmde zwembad van WellCome Wellness kijk je uit over het water. Als hotelgast kun je samen gratis zwemmen en naar de sauna.',
        stay:'De wellness is dagelijks open van 07.00 tot 22.00 uur. In het zwembad is badkleding verplicht. In de sauna en het Turks stoombad ga je zonder badkleding. Behandelingen zijn apart bij te boeken.'
      };
      if (topic==='kamer') return {
        heading:'Jullie Superior kamer met balkon',
        opening:'Begin de ochtend met koffie op je eigen balkon. De kamer heeft een regendouche, een dubbele wastafel en een apart toilet. De open badkamer kun je afsluiten van het slaapgedeelte.',
        stay:'Je slaapt in een tweepersoonsbed of twee aparte bedden. Het ontbijt voor twee is inbegrepen. Bekijk bij Jouw verblijf de kamer en de voorwaarden voor de gekozen nacht.'
      };
      return {
        heading:'Samen een nacht aan het IJ',
        opening:'Wandel langs het water op het Java-eiland en stap bij Hotel Jakarta de tropische binnentuin in. Vanuit het verwarmde zwembad zie je de boten over het IJ varen.',
        stay:'Jullie overnachten in een Superior kamer met balkon. Ontbijt voor twee en toegang tot het zwembad en de sauna zijn inbegrepen. Kies een datum en bekijk de kamer en voorwaarden bij Jouw verblijf.'
      };
    }
    const meal = board==='Inclusief ontbijt' ? 'Het ontbijt is inbegrepen.' : board==='Zonder maaltijden' ? 'Maaltijden zijn niet inbegrepen.' : board ? board+'.' : '';
    const choice = policy.mode === 'fixed-options' ? 'Kies een datum om de prijs te zien.' :
      policy.mode === 'free-calendar' ? 'Kies zelf wanneer je aankomt en vertrekt.' : 'Kies een verblijf van '+policy.min_nights+' tot '+policy.max_nights+' nachten.';
    return {heading,opening,stay:'Je verblijft '+group+' bij '+hotel+'. '+meal+' '+choice};
  }

  const CONFIG = Object.assign({
    dealsEndpoint: "https://xgrq-dkge-tace.n7e.xano.io/api:seasondeals-public/deals",
    checkoutEndpoint: "https://xgrq-dkge-tace.n7e.xano.io/api:seasondeals-public/create-checkout-session",
    supplierCheckoutEndpoint: "https://xgrq-dkge-tace.n7e.xano.io/api:seasondeals-public/supplier/production/guest-checkout",
    homePage: "index.html",
    locale: "nl-NL",
    currency: "EUR"
  }, window.SEASONDEALS_CONFIG || {});
  const container = document.getElementById("deal-detail");
  const cmsDealId = container?.dataset.sdDealId;
  const dealId = cmsDealId || new URLSearchParams(window.location.search).get("id");
  let mottoDecember = [36,41].includes(Number(dealId));
  let delftDecember = Number(dealId) === 41;
  const promoArrival = '2026-12-04', promoDeparture = '2026-12-05';
  let selectedOffer = null;
  let reviewStayInline = null;
  let rateRef = null;
  function validMottoOffer(o) {
    return o && [o.room,o.board,o.cancellation].every(v=>typeof v==='string' && v.trim()) &&
      Number.isFinite(o.price) && o.price>0 && Array.isArray(o.local_fees) &&
      o.local_fees.every(f=>f && typeof f.description==='string' && f.currency==='EUR' &&
        f.pay_at_property===true && Number.isFinite(f.amount) && f.amount>=0);
  }
  function mottoDifferences(before,after) {
    const labels={room:'Kamer',board:'Verzorging',price:'Online te betalen',local_fees:'Ter plaatse te betalen',cancellation:'Annuleringsvoorwaarden'};
    const comparable = (key,value) => {
      if (key === 'local_fees') return JSON.stringify(value.map(f=>[f.description,f.amount,f.currency]).sort());
      const label = String(value).trim();
      if (key === 'board' && /^(breakfast included|ontbijt inbegrepen)$/i.test(label)) return 'Ontbijt inbegrepen';
      return label;
    };
    return Object.keys(labels).filter(k=>comparable(k,before[k])!==comparable(k,after[k])).map(k=>({field:k,label:labels[k],before:before[k],after:after[k]}));
  }
  let deal = null;
  let gallery = [];
  let activePhoto = 0;
  let checkoutBusy = false;
  let submittingAfterCheck = false;
  let dealLoading = false;
  let dealRetry;
  let renderedDeal = null;
  let stayCapability = null;
  // A background tab can start hidden. Resume the deferred first load once.
  let initialLoadDeferred = false;
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden && (initialLoadDeferred || deal?.price_is_current === false)) loadDeal();
  });

  if (!dealId) return showError("Geen deal geselecteerd", "Open een deal via de SeasonDeals-homepage om alle informatie te bekijken.");
  loadDeal();

  async function loadDeal() {
    if (dealLoading) return;
    if (checkoutBusy) { clearTimeout(dealRetry); dealRetry=setTimeout(loadDeal,15000); return; }
    clearTimeout(dealRetry);
    if (document.hidden) {
      if (!deal) initialLoadDeferred = true;
      return;
    }
    initialLoadDeferred = false;
    dealLoading = true;
    const previousDeal = deal;
    let pendingDeal=previousDeal;
    // CMS hotel pages can request the public date policy alongside the deal.
    const readPolicy = () => fetch(CONFIG.dealsEndpoint.replace(/\/deals$/, '/supplier/production/stay-options'),{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({deal_id:Number(dealId),stay:null}),signal:AbortSignal.timeout(15000)}).catch(()=>null);
    const policyRequest = cmsDealId && Number(dealId)>0 ? readPolicy() : null;
    try {
      const response = await fetch(cmsDealId ? `${CONFIG.dealsEndpoint}/${encodeURIComponent(dealId)}` : CONFIG.dealsEndpoint, { method: "GET", mode: "cors", credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(15000), headers: { Accept: "application/json" } });
      const data = response.ok ? await response.json() : null;
      pendingDeal = cmsDealId ? (data?.deal || data) : resolveDeals(data).find((item) => String(item?.id) === String(dealId));
      if (String(pendingDeal?.id) !== String(dealId)) pendingDeal = null;
      if (!pendingDeal || pendingDeal.source === 'provider_sync') {
      // Approved flexible stays remain accessible even when the old fixed offer expires.
      // The capability endpoint independently checks approval and exact supplier identity.
      try {
        const capResponse=await (policyRequest || readPolicy());
        if(capResponse?.ok){const p=await capResponse.json();stayCapability=p;if(p.mode==='fixed-options'){mottoDecember=false;delftDecember=false;}if(validStayPolicy(p,Number(dealId))&&p.deal?.id===Number(dealId)&&p.deal.source==='provider_sync'&&(p.deal.booking_enabled===false||['free-calendar','fixed-options'].includes(p.mode)&&p.can_book===true)){pendingDeal={...(pendingDeal?.content_verified===true?pendingDeal:{}),...p.deal};if(checkoutBusy)return;deal=pendingDeal;gallery=getImages(pendingDeal);renderFlexibleDeal(p);bindDealEvents();await initStayChoice(p);return;}}
      }catch{}
      }
      if (Number(dealId) === 83 || pendingDeal?.stay_policy?.mode==='fixed-options') return showError('Verblijven tijdelijk niet beschikbaar', 'We kunnen nu niet zien welke datums vrij zijn. Probeer het later nog eens.',true);
      if (mottoDecember) return showError('Aanbod niet bevestigd', 'Het verblijf van 4 tot 5 december kan nu niet worden bevestigd. Controleer opnieuw of bekijk onze andere deals.',true);
      if (!response.ok) throw new Error(`De dealservice gaf status ${response.status}.`);
      if (!pendingDeal || !isPublicDeal(pendingDeal)) {
        // Hidden supplier offers are absent from /deals. Resolve their public status
        // separately so old links retain the reason; concepts remain protected by 404.
        const statusResponse = await fetch(CONFIG.dealsEndpoint.replace(/\/deals$/, '/supplier/production/availability-status'), {method:'POST',mode:'cors',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({deal_id:Number(dealId)}),signal:AbortSignal.timeout(45000)});
        if (statusResponse.ok) {
          const availability = await statusResponse.json();
          return showError(availability.status === 'expired' ? 'Deze deal is verlopen' : availability.status === 'unavailable' ? 'Deze deal is niet beschikbaar' : 'Beschikbaarheid niet bevestigd', availability.message || 'Probeer het later opnieuw.');
        }
        return showError("Deze deal is niet beschikbaar", "De aanbieding is mogelijk afgelopen, uitverkocht of tijdelijk offline.");
      }
      if(pendingDeal.source==='provider_sync') {
        let availability={status:'unknown',available:false};
        try {
          const statusResponse=await fetch(CONFIG.dealsEndpoint.replace(/\/deals$/, '/supplier/production/availability-status'),{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({deal_id:Number(dealId)}),signal:AbortSignal.timeout(45000)});
          if(statusResponse.status===404 || statusResponse.status===403)return showError('Deze deal is niet beschikbaar','De aanbieding is niet meer gepubliceerd.');
          if(statusResponse.ok)availability=await statusResponse.json();
        }catch{}
        if(['expired','unavailable','mapping_required'].includes(availability.status))return showError(availability.status==='expired'?'Deze deal is verlopen':'Deze deal is niet beschikbaar',availability.message||'Bekijk onze andere aanbiedingen.');
        if(availability.available===true) {
          // The refresh may have changed the price and terms. Reload the public snapshot.
          try {
            const fresh=await fetch(`${CONFIG.dealsEndpoint}/${encodeURIComponent(dealId)}`,{cache:'no-store',signal:AbortSignal.timeout(15000)});
            const freshData=fresh.ok?await fresh.json():null;
            const updated=freshData?.deal||freshData;
            if(!updated || !isPublicDeal(updated))return showError('Deze deal is niet beschikbaar','Bekijk onze andere aanbiedingen.');
            pendingDeal=updated;
            if(pendingDeal.price_is_current===false)availability={status:'unknown',available:false};
          }catch{availability={status:'unknown',available:false};}
        }
        pendingDeal.availability_status=availability.status;
        pendingDeal.price_is_current=availability.available===true;
        if(!pendingDeal.price_is_current) {
          pendingDeal.booking_enabled=false;
        }
      }
      if (checkoutBusy) { pendingDeal=previousDeal; dealRetry=setTimeout(loadDeal,15000); return; }
      const snapshot = JSON.stringify(pendingDeal, (key,value) => /^(availability_checked_at|availability_valid_until|updated_at|last_synced_at)$/.test(key) ? undefined : value);
      if (snapshot !== renderedDeal) {
        deal = pendingDeal;
        gallery = getImages(pendingDeal);
        renderDeal();
        bindDealEvents();
        initStayChoice(stayCapability);
        renderedDeal = snapshot;
      }
    } catch (error) {
      console.error("SeasonDeals detail failed:", error);
      pendingDeal = previousDeal;
      if (renderedDeal && pendingDeal?.source === 'provider_sync' && !checkoutBusy && pendingDeal.price_is_current === true) {
        pendingDeal={...deal,price_is_current:false,booking_enabled:false};
        deal=pendingDeal;renderDeal();bindDealEvents();renderedDeal=null;
      }
      if (!previousDeal) showError("De deal kon niet worden geladen", "De controle is niet gelukt. Probeer opnieuw of bekijk onze andere deals.",true);
    } finally { dealLoading=false; }
  }

  // SD-BOEKINGSBLOK-20261228. Same markup and styles on CMS pages and /dea.
  // Emit the scoped style once. No external stylesheet or image on the checkout path.
  function ensureStayStyles() {
    if (document.getElementById('sd-stay-design')) return;
    const style=document.createElement('style');
    style.id='sd-stay-design';
    style.textContent=`.booking-card.sd-booking{box-shadow:0 9px 26px #3d382411;padding:24px;min-width:0;border:1px solid #e6e1d7;border-radius:20px;max-width:none}
.booking-card.sd-booking .sd-week-calendar{container-type:inline-size}
.booking-card.sd-booking .sd-quick-stays{margin:0 0 18px;padding:0;border:0}
.booking-card.sd-booking .sd-list-title{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:0 0 13px}
.booking-card.sd-booking .sd-list-title h3,.booking-card.sd-booking .sd-week-selection h3{margin:0;color:#042821;font:700 23px/1.1 var(--serif);letter-spacing:-.55px}
.booking-card.sd-booking .sd-list-title>span{font-size:11px;color:#4b655d;text-align:right}
.booking-card.sd-booking .sd-quick-list{gap:7px}
.booking-card.sd-booking .sd-quick-option{border-radius:11px;padding:10px 13px;gap:12px;min-height:60px;background:white;color:#092f27;border:1px solid #e1dfd7;transition:background .12s,border-color .12s}
.booking-card.sd-booking .sd-quick-option strong{font-size:13px;font-weight:700;letter-spacing:-.12px}
.booking-card.sd-booking .sd-quick-option small{font-size:11px;color:#4b655d;margin-top:1px}
.booking-card.sd-booking .sd-quick-price strong{font-size:16px;letter-spacing:-.3px;font-variant-numeric:tabular-nums}
.booking-card.sd-booking .sd-quick-option .sd-mark{display:grid;place-items:center;flex:0 0 18px;height:18px;border:1.4px solid #b2c2bd;border-radius:100%}
.booking-card.sd-booking .sd-quick-option[aria-pressed=true]{background:#edf6f1;border-color:#1a6352}
.booking-card.sd-booking .sd-quick-option[aria-pressed=true] .sd-mark{background:#0b5946;color:white;border:1px solid #0b5946}
.booking-card.sd-booking .sd-quick-option[aria-pressed=false] svg{visibility:hidden}
.booking-card.sd-booking .sd-week-selection{background:#fff8ef;border-radius:14px;padding:17px 17px 16px;margin:0;line-height:1.45}
.booking-card.sd-booking .sd-room{display:grid;margin-top:9px;gap:2px;word-break:normal;overflow-wrap:anywhere;font-size:13px;line-height:1.4}
.booking-card.sd-booking .sd-room>strong{font-weight:700;letter-spacing:-.15px}
.booking-card.sd-booking .sd-room>span{font-size:12px;color:#436055;display:flex;align-items:center;gap:6px}
.booking-card.sd-booking .sd-week-summary-dates{margin:15px 0 0;gap:10px;display:grid;grid-template-columns:1fr 1fr}
.booking-card.sd-booking .sd-week-summary-dates>span{font-size:11px;color:#53645f}
.booking-card.sd-booking .sd-week-summary-dates>span+span{border-left:1px solid #e4dbcd;padding-left:17px}
.booking-card.sd-booking .sd-week-summary-dates strong{color:#082e26;font-size:14px;margin:2px 0 0}
.booking-card.sd-booking .sd-prices{margin-top:14px;padding:13px 0 0;border-top:1px solid #e6ded1;font-size:13px;display:grid;gap:7px}
.booking-card.sd-booking .sd-money,.booking-card.sd-booking .sd-week-summary-total{display:flex;justify-content:space-between;align-items:baseline;gap:5px;font-variant-numeric:tabular-nums}
.booking-card.sd-booking .sd-money>span:last-child,.booking-card.sd-booking .sd-week-summary-total>strong{white-space:nowrap}
.booking-card.sd-booking .sd-week-summary-total{font-size:14px;border-top:0;padding:0;margin:0;font-weight:700;letter-spacing:-.25px}
.booking-card.sd-booking .sd-week-summary-total>strong{font-size:23px;letter-spacing:-.6px;line-height:1.15}
.booking-card.sd-booking .sd-stay-terms{background:#e8f5ed;color:#0b5140;font-size:12px;line-height:1.5;border-radius:11px;margin:14px 0 0;overflow-wrap:anywhere}
.booking-card.sd-booking .sd-stay-terms summary{list-style:none;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:12px 13px;cursor:pointer}
.booking-card.sd-booking summary::-webkit-details-marker{display:none}
.booking-card.sd-booking .sd-stay-terms summary span{display:block}
.booking-card.sd-booking .sd-stay-terms summary b{display:block;font-size:13px;letter-spacing:-.12px}
.booking-card.sd-booking .sd-stay-terms summary svg{flex:none;margin-top:2px}
.booking-card.sd-booking .sd-stay-terms[open] summary svg{transform:rotate(180deg)}
.booking-card.sd-booking .sd-stay-terms summary u{display:block;font-size:11.5px;text-underline-offset:2px;margin-top:4px}
.booking-card.sd-booking .sd-stay-terms .body{margin:0 13px;padding:9px 0 12px;border-top:1px solid #cce4d6}
.booking-card.sd-booking .sd-stay-terms[open] .more,.booking-card.sd-booking .sd-stay-terms:not([open]) .less{display:none}
.booking-card.sd-booking .booking-submit{width:100%;margin:15px 0 0;min-height:50px;border-radius:11px;color:white;background:#073f35;box-shadow:none;font-size:13px;letter-spacing:.65px;font-weight:700;text-transform:uppercase;gap:12px}
.booking-card.sd-booking .booking-submit:hover{background:#0b5749;box-shadow:none;transform:none}
.booking-card.sd-booking .sd-safe,.booking-card.sd-booking .sd-mail{display:flex;align-items:center;justify-content:center;gap:6px;color:#476259;font-size:12px}
.booking-card.sd-booking .sd-safe{font-weight:700;margin:14px 0 4px}
.booking-card.sd-booking .sd-help{text-align:center;color:#476259;font-size:11.5px;line-height:1.5;text-wrap:pretty}
.booking-card.sd-booking .sd-mail{font-size:11.5px;margin-top:11px;flex-wrap:wrap;gap:4px}
.booking-card.sd-booking .sd-mail a{text-underline-offset:2px;color:#0b5140;overflow-wrap:anywhere}
@container(max-width:330px){
.booking-card.sd-booking .sd-list-title h3{font-size:21px}
.booking-card.sd-booking .sd-list-title>span{font-size:10px}
.booking-card.sd-booking .sd-week-selection{padding:14px}
.booking-card.sd-booking .sd-week-summary-total{font-size:13px}
.booking-card.sd-booking .sd-week-summary-total>strong{font-size:21px}
.booking-card.sd-booking .sd-week-summary-dates strong{font-size:13px}
.booking-card.sd-booking .sd-quick-option{gap:8px;padding:10px 12px}
.booking-card.sd-booking .sd-quick-price strong{font-size:15px}}
@container(max-width:280px){
.booking-card.sd-booking .sd-week-summary-total{flex-wrap:wrap}
.booking-card.sd-booking .sd-week-summary-total strong{margin-left:auto}
.booking-card.sd-booking .sd-list-title{align-items:center}
.booking-card.sd-booking .sd-quick-option{gap:6px;padding:9px}
.booking-card.sd-booking .sd-quick-option strong{font-size:12px}
.booking-card.sd-booking .sd-quick-price strong{font-size:14px}
.booking-card.sd-booking .sd-week-summary-dates>span+span{padding-left:9px}
.booking-card.sd-booking .sd-week-summary-dates{gap:5px}
.booking-card.sd-booking .sd-money{font-size:12px}
.booking-card.sd-booking .sd-week-selection{padding:11px}}
.booking-card.sd-booking .booking-form{min-width:0;gap:0}
.booking-card.sd-booking .booking-form>*{min-width:0}
.booking-card.sd-booking .booking-message:empty,.booking-card.sd-booking [hidden]{display:none!important}
.booking-card.sd-booking .sd-quick-price{max-width:45%;overflow-wrap:anywhere}
.booking-card.sd-booking .sd-stay-total{border-top:1px solid #e6ded1;padding-top:7px;font-weight:700}
.booking-card.sd-booking .sd-week-summary-total{flex-wrap:wrap}
.booking-card.sd-booking .sd-money{flex-wrap:wrap}
.booking-card.sd-booking .sd-money>span:last-child,.booking-card.sd-booking .sd-week-summary-total>strong{margin-left:auto}
.booking-card.sd-booking .sd-week-selection .sd-room>span{display:flex}
.booking-card.sd-booking .sd-week-selection .sd-room svg{flex-shrink:0}
.booking-card.sd-booking .sd-stay-terms summary span,.booking-card.sd-booking .sd-week-summary-dates>span{min-width:0}
.booking-card.sd-booking .sd-week-selection .sd-stay-terms summary{font-weight:400;text-align:left}
.booking-card.sd-booking .sd-week-selection .sd-stay-terms summary b{font-weight:700}
.booking-card.sd-booking .sd-week-selection .sd-stay-terms summary u{color:inherit}
.booking-card.sd-booking .sd-stay-terms .body{text-align:left}
.booking-card.sd-booking .sd-week-selection .sd-stay-terms summary,.booking-card.sd-booking .sd-week-selection .sd-stay-terms{color:#0b5140}
.booking-card.sd-booking .sd-week-selection .sd-week-summary-dates strong{display:block}
.booking-card.sd-booking .sd-week-calendar #sd-flex-price-check{margin-top:15px}
.booking-card.sd-booking .sd-week-calendar .sd-quick-stays .sd-list-title h3{margin:0}
.booking-card.sd-booking .sd-week-calendar .sd-week-result:not(:empty){margin-top:10px}
.booking-card.sd-booking .sd-booking-info{margin:0;padding:0}
.booking-card.sd-booking .sd-week-selection .sd-occupancy{font-size:12px;margin:6px 0 0;color:#436055}
@media(max-width:795px){
.booking-card.sd-booking{padding:18px}}
@media(max-width:360px){
.booking-card.sd-booking{padding:13px}}`;
    document.head.append(style);
  }
  function stayHelp(){
    return '<div class="sd-booking-info"><div class="sd-safe"><svg width="14" height="14" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"><path d="M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>Veilig betalen via Stripe</div><div class="sd-help">Na betaling en bevestiging door het hotel ontvang je de boekingsbevestiging en voucher per e-mail.</div><div class="sd-mail">Hulp nodig? <a href="mailto:klantenservice@seasondeals.nl">klantenservice@seasondeals.nl</a></div></div>';
  }

  function renderDeal(flexiblePolicy = null) {
    const stayPicker = ['fixed-options','free-calendar'].includes(flexiblePolicy?.mode);
    if(stayPicker) ensureStayStyles();
    const checking = deal.source === "provider_sync" && !flexiblePolicy && deal.price_is_current !== true;
    const title = text(deal.title || deal.name, "SeasonDeals deal");
    const hotel = text(deal.hotel_name || deal.hotel?.name, "SeasonDeals");
    const city = displayCity(deal.city || deal.hotel?.city);
    const country = text(deal.country || deal.hotel?.country, "");
    const location = [city, country].filter(Boolean).join(", ");
    const price = positiveNumber(deal.deal_price, deal.price);
    const original = number(deal.original_price) || price;
    const saving = original > price ? original - price : 0;
    const rating = number(deal.review_score ?? deal.hotel?.review_score);
    const reviews = number(deal.review_count ?? deal.hotel?.review_count);
    const amenities = getAmenities(deal);
    if (Number(deal.id)===281 && !amenities.some(row=>/zwembad|sauna/i.test(row[2]))) {
      amenities.push([true,'≈','Zwembad en sauna','Gratis voor hotelgasten']);
    }
    const excluded = Array.isArray(deal.excluded_items) ? deal.excluded_items : [];
    const remaining = getRemaining(deal);
    const maxGuests = Math.max(1, Math.min(20, number(deal.max_guests) || 10));
    const travelStart = toDate(deal.travel_period_start);
    const travelEnd = toDate(deal.travel_period_end);
    // Leave the source fields used to compare checkout terms untouched.
    const copy = flexiblePolicy && !mottoDecember ? stayCopy(deal,flexiblePolicy,city,hotel) : null;
    const originalRoom = String(deal.room || deal.room_type || '').trim();
    const describe = value => deal.source === 'provider_sync' && originalRoom
      ? value.split(originalRoom).join(roomText(originalRoom)) : value;
    const mainDescription = copy ? copy.opening : describe(text(deal.short_description || deal.description, "Ontdek deze bijzondere SeasonDeals-aanbieding en bekijk hieronder alles wat is inbegrepen."));
    const longDescription = copy ? copy.stay : describe(text(deal.long_description, ""));
    const policy = text(deal.cancellation_policy, "Controleer vóór het boeken altijd de voorwaarden van deze deal. Neem bij vragen contact op met SeasonDeals.");
    // Preserve the server-generated SEO title on canonical CMS pages.
    if (!cmsDealId) document.title = `${title} · SeasonDeals`;

    container.innerHTML = `<div class="detail-container${flexiblePolicy?.mode === 'fixed-options' ? ' fixed-weekend-deal' : ''}">
      <nav class="detail-breadcrumbs" aria-label="Broodkruimel"><a href="${escapeAttribute(CONFIG.homePage)}">Home</a><span>›</span><a href="${escapeAttribute(CONFIG.homePage)}#deals">Deals</a><span>›</span><span>${escapeHtml(title)}</span></nav>
      ${renderGallery(title)}
      <header class="detail-heading"><div><span class="detail-kicker">${escapeHtml(formatCategory(getCategory(deal)))}${location ? ` · ${escapeHtml(location)}` : ""}</span><h1>${escapeHtml(title)}</h1><div class="detail-subline"><strong>${escapeHtml(hotel)}</strong>${rating > 0 ? `<span class="detail-rating">★ ${escapeHtml(formatDecimal(rating))}${reviews > 0 ? ` · ${escapeHtml(formatNumber(reviews))} beoordelingen` : ""}</span>` : ""}${deal.star_rating > 0 ? `<span>${"★".repeat(Math.min(5, Math.round(deal.star_rating)))} hotel</span>` : ""}${flexiblePolicy ? (mottoDecember ? '<span class="detail-stock">4–5 december</span>' : '<span class="detail-stock">Kies je datums</span>') : deal.source === "provider_sync" ? `<span class="detail-stock">${checking ? "Beschikbaarheid nog niet bevestigd" : "● Beschikbaar"}</span>` : remaining !== null ? `<span class="detail-stock${remaining <= 5 ? " is-low" : ""}">● ${remaining === 0 ? "Uitverkocht" : `Actuele voorraad: ${formatNumber(remaining)}`}</span>` : ""}</div></div><div class="detail-heading-actions"><button class="detail-icon-button" id="share-deal" type="button" aria-label="Deal delen">↗</button><button class="detail-icon-button" id="save-deal" type="button" aria-label="Deal opslaan">♡</button></div></header>
      <div class="detail-layout"><article class="detail-content">
        <section><span class="detail-section-label">Over deze deal</span><h2>${copy ? escapeHtml(copy.heading) : 'Een bijzonder moment voor een mooie prijs.'}</h2><p>${escapeHtml(mainDescription)}</p>${longDescription && longDescription !== mainDescription ? `<p class="detail-description-long">${formatText(longDescription)}</p>` : ""}</section>
        ${amenities.length ? `<section><span class="detail-section-label">Dit is inbegrepen</span><h2>Jouw verblijf</h2><div class="amenities-grid">${amenities.map(renderAmenity).join("")}</div></section>` : ""}
        ${Array.isArray(deal.facility_items) && deal.facility_items.length ? `<section><h2>Voorzieningen en voorwaarden</h2><div class="amenities-grid">${deal.facility_items.map(row => renderAmenity([true,row.icon,row.label,row.detail])).join("")}</div></section>` : ""}
        <section><span class="detail-section-label">${flexiblePolicy ? "Je datums" : "Geldigheid"}</span><h2>${flexiblePolicy ? "Wanneer wil je gaan?" : "Wanneer is deze deal geldig?"}</h2><div class="period-card"><div><span>${flexiblePolicy?.mode==='fixed-options'?'Aankomst':'Te gebruiken vanaf'}</span><strong>${flexiblePolicy?.mode==='fixed-options'?'Kies een beschikbare datum':travelStart ? formatDate(travelStart) : "Zie dealvoorwaarden"}</strong></div><div><span>${flexiblePolicy?.mode==='fixed-options'?'Vertrek':flexiblePolicy ? "Laatste vertrek"  : "Te gebruiken tot en met"}</span><strong>${flexiblePolicy?.mode==='fixed-options'?'Je ziet de vertrekdatum bij je keuze':travelEnd ? formatDate(travelEnd) : flexiblePolicy?.mode==='free-calendar'?"Zelf te kiezen":"Zie dealvoorwaarden"}</strong></div></div></section>
        ${stayPicker?'':`<section><span class="detail-section-label">Annuleren en wijzigen</span><h2>Goed om vooraf te weten.</h2><div class="policy-card">${formatText(copy ? 'Kies je datum en bekijk bij de boekknop tot wanneer je kunt annuleren en wat je terugkrijgt.' : cancellationText(policy))}</div></section>`}
      </article>
      <aside class="booking-card${stayPicker?' sd-booking':''}" aria-label="${flexiblePolicy ? "Verblijf kiezen" : "Deal boeken"}"><div class="booking-price" ${flexiblePolicy ? 'hidden style="display:none"' : ""}><span>${!checking && original > price ? `<del>${escapeHtml(formatCurrency(original))}</del>` : ""}<strong>${checking ? "Laatst bekend: " : ""}${escapeHtml(formatCurrency(price))}</strong><small>${deal.max_guests > 1 ? `voor maximaal ${formatNumber(deal.max_guests)} personen` : "per boeking"}</small></span>${!checking && saving > 0 ? `<span class="booking-save">Bespaar ${escapeHtml(formatCurrency(saving))}</span>` : ""}</div>
        ${checking ? '<p class="notice" role="status">Je ziet de laatst bekende prijs. Controleer opnieuw of de kamer nog vrij is en wat je betaalt.</p><button id="retry-deal" class="button button-primary" type="button">Opnieuw controleren →</button><p><a href="/#deals">Bekijk andere deals</a></p>' : ''}
        ${!checking && deal.source === "provider_sync" && deal.booking_enabled !== true ? '<p class="notice">Je kunt deze deal binnenkort boeken.</p>' : ''}${checking ? '' : `<form id="booking-form" class="booking-form" ${flexiblePolicy ? 'hidden style="display:none"' : ""} novalidate><div class="booking-dates"><label>Check-in<input id="sd-checkin" name="checkin" type="date" required></label><label>Check-out<input id="sd-checkout" name="checkout" type="date" required></label></div><label>Aantal gasten<select id="sd-guests" name="guests">${Array.from({length:maxGuests},(_,i)=>`<option value="${i+1}">${i+1} ${i ? "gasten" : "gast"}</option>`).join("")}</select></label><div id="booking-message" class="booking-message" role="alert"></div><button id="sd-check-availability" class="button button-primary booking-submit" type="submit" ${deal.source === "provider_sync" && deal.booking_enabled !== true ? "disabled" : ""}>Bekijk beschikbaarheid & boek <span>→</span></button></form>`}
        ${stayPicker ? stayHelp() : flexiblePolicy ? "<div class=\"booking-assurances\"><div><span aria-hidden=\"true\">♢</span><p><strong>Veilig betalen via Stripe</strong><br>Bij Stripe vul je de naam van de hoofdgast in en kies je hoe je betaalt.</p></div><div><span aria-hidden=\"true\">▱</span><p><strong>Bevestiging en voucher</strong><br>Na betaling en bevestiging door het hotel ontvang je beide per e-mail.</p></div><div><span aria-hidden=\"true\">✉</span><p style=\"min-width:0;overflow-wrap:anywhere\"><strong>Hulp nodig?</strong><br><a href=\"mailto:klantenservice@seasondeals.nl\" style=\"color:#0e5849;text-decoration:underline\">klantenservice@seasondeals.nl</a></p></div></div>" : `<div class="booking-assurances"><div><span>♢</span><p><strong>Veilig betalen via Stripe</strong><br>Je betaling wordt beveiligd verwerkt.</p></div><div><span>▱</span><p><strong>Direct je voucher</strong><br>Na betaling ontvang je de bevestiging per e-mail.</p></div><div><span>◇</span><p><strong>Transparante voorwaarden</strong><br>Geen onverwachte verplichte kosten achteraf.</p></div></div>`}${remaining !== null ? `<p class="availability${remaining <= 5 ? " is-low" : ""}"><span>●</span> Actuele voorraad: <strong>${formatNumber(remaining)} ${remaining === 1 ? "deal" : "deals"}</strong></p>` : ""}
      </aside></div>
    </div>${renderLightbox(title)}`;
    setDateLimits(travelStart, travelEnd);
  }

  function renderFlexibleDeal(policy) {
    // Reuse the original detail layout and verified public hotel information.
    // Replace only fixed-stay facts; never present the old quote as a flexible price.
    const extras = Array.isArray(deal.included_items) ? deal.included_items.filter(row => !['☾','▱','♧'].includes(row.icon)) : [];
    deal = {...deal,
      title: Number(deal.id)===281 && policy.mode==='fixed-options' && policy.guests===2 ? 'Hotel Jakarta Amsterdam' : `Kies je verblijf bij ${text(deal.hotel_name,'het hotel')}`,
      short_description: policy.mode==='fixed-options'?`Kies één van de aangeboden verblijven. ${deal.room} voor ${policy.guests} personen.`:policy.mode==='free-calendar'?`Kies zelf je aankomst en vertrek. ${deal.room} voor ${policy.guests} personen.`:`${policy.min_nights}–${policy.max_nights} nachten in ${deal.room} voor ${policy.guests} personen.`,
      long_description: `Verblijf bij ${text(deal.hotel_name,'het hotel')} in ${deal.room}. ${deal.board}. ${policy.mode==='fixed-options'?'Kies één van de aangeboden vaste verblijven.':'Kies zelf jouw aankomst en vertrek.'} De actuele totaalprijs en annuleringsvoorwaarden worden voor jouw datums gecontroleerd.`,
      price: null, deal_price: null, original_price: null,
      travel_period_start: policy.mode==='fixed-options'?policy.options[0].checkin:policy.start, travel_period_end: policy.mode==='fixed-options'?policy.options.at(-1).checkout:policy.end,
      minimum_nights: policy.mode==='fixed-options'?(Date.parse(policy.options[0].checkout)-Date.parse(policy.options[0].checkin))/86400000:policy.min_nights, max_guests: policy.guests,
      cancellation_policy: 'De annuleringsvoorwaarden en totaalprijs worden getoond voor jouw gekozen datums.',
      content_verified: true,
      included_items: [
        {icon:'☾',label:policy.mode==='fixed-options'?'Keuze uit vaste verblijven':policy.mode==='free-calendar'?'Vrije datumkeuze':`${policy.min_nights}–${policy.max_nights} nachten naar keuze`,detail:policy.mode==='fixed-options'?'Kies hieronder jouw verblijf':'Kies zelf aankomst en vertrek'},
        {icon:'▱',label:deal.room,detail:deal.board},
        {icon:'♧',label:`Voor ${policy.guests} personen`,detail:'Bezetting van de aangeboden kamer'},
        ...extras
      ]
    };
    if (policy.mode === 'fixed-options' && Number(deal.id) === 83) {
      Object.assign(deal, {
        short_description: 'Eén overnachting voor twee personen in een standaardkamer met twee aparte bedden, inclusief ontbijt.',
        long_description: '',
        included_items: [
          {icon:'☾',label:'1 overnachting',detail:'Kies uit de aangeboden weekenden'},
          {icon:'▱',label:'Standaard tweepersoonskamer',detail:'Twee aparte bedden'},
          {icon:'♧',label:'Voor 2 personen',detail:'Bezetting van de aangeboden kamer'},
          {icon:'☕',label:'Inclusief ontbijt',detail:'Ontbijt voor twee personen'}
        ]
      });
    }
    if (mottoDecember) {
      Object.assign(deal, {title:delftDecember?'Vrijdagnacht bij WestCord Hotel Delft':'Vrijdagnacht bij Motto by Hilton Rotterdam City Centre',
        room:delftDecember?'Comfort Room':'Compact King Room', board:'Zonder maaltijden',
        short_description:`Vrijdag 4 tot zaterdag 5 december 2026. Eén nacht voor twee volwassenen in een ${delftDecember?'Comfort Room':'Compact King Room'}, zonder ontbijt.`,
        long_description:'',
        travel_period_start:promoArrival,travel_period_end:promoDeparture,
        cancellation_policy:'De voorwaarden van het beschikbare verblijf staan bij de boekknop.',
        included_items:[{icon:'☾',label:'1 overnachting',detail:'4 tot 5 december 2026'},{icon:'▱',label:'Kamer voor twee',detail:'Zie het actuele aanbod bij de boekknop'},{icon:'♧',label:'2 volwassenen',detail:'Eén kamer voor twee'},...extras]});
    }
    renderDeal(policy);
  }

  function renderGallery(title) {
    if (!gallery.length) return `<div class="detail-gallery detail-gallery-single"><div class="detail-photo"><div class="detail-placeholder"><strong>SeasonDeals</strong><small>Hot offers, cool prices</small></div></div></div>`;
    const visible = gallery.slice(0, 3);
    return `<div class="detail-gallery${visible.length === 1 ? " detail-gallery-single" : ""}">${visible.map((url,index)=>`<button class="detail-photo" type="button" data-photo="${index}" aria-label="Foto ${index+1} van ${gallery.length} openen"><img src="${escapeAttribute(url)}" alt="${escapeAttribute(title)}${index ? `, foto ${index+1}` : ""}"><span class="detail-photo-overlay"></span>${index === visible.length-1 && gallery.length > 1 ? `<span class="gallery-count">▦ Bekijk alle ${gallery.length} foto’s</span>` : ""}</button>`).join("")}</div>`;
  }

  function renderLightbox(title) { return gallery.length ? `<div id="deal-lightbox" class="lightbox" role="dialog" aria-modal="true" aria-label="Fotogalerij"><button class="lightbox-close" type="button" aria-label="Sluiten">×</button><button class="lightbox-nav lightbox-prev" type="button" aria-label="Vorige foto">‹</button><img id="lightbox-image" src="${escapeAttribute(gallery[0])}" alt="${escapeAttribute(title)}"><button class="lightbox-nav lightbox-next" type="button" aria-label="Volgende foto">›</button><span id="lightbox-counter" class="lightbox-counter">1 / ${gallery.length}</span></div>` : ""; }

  // The actual option is visible, not just present somewhere below the fold.
  let stopStayView = () => {};
  function observeStayView(node) {
    stopStayView();
    if (!node || typeof IntersectionObserver !== 'function' || funnelSent.has('page|options')) return;
    let visible=false;
    const report=()=>{
      if (!visible || !node.isConnected || document.hidden) return;
      if (trackFunnel('options','page')) stopStayView();
    };
    const observer=new IntersectionObserver(entries=>{
      const last=entries[entries.length-1];
      visible=last.isIntersecting && last.intersectionRatio>=0.5;
      report();
    },{threshold:0.5});
    stopStayView=()=>{
      observer.disconnect();
      window.removeEventListener('seasondeals:consent',report);
      document.removeEventListener('visibilitychange',report);
    };
    window.addEventListener('seasondeals:consent',report);
    document.addEventListener('visibilitychange',report);
    observer.observe(node);
  }
  function bindDealEvents() {
    try {
      const seen = () => window.dispatchEvent(new Event('sd:hotel-rendered'));
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', seen, {once:true});
      else seen();
    } catch (_) { /* Optional measurement. */ }
    stopStayView();
    bindDealRetry();
    document.querySelectorAll("[data-photo]").forEach((button) => button.addEventListener("click", event => {
      openPhoto(number(button.dataset.photo) || 0);
      if(event.isTrusted) trackFunnel('photo','page');
    }));
    document.querySelector(".lightbox-close")?.addEventListener("click", closePhoto);
    document.querySelector(".lightbox-prev")?.addEventListener("click", () => movePhoto(-1));
    document.querySelector(".lightbox-next")?.addEventListener("click", () => movePhoto(1));
    document.getElementById("deal-lightbox")?.addEventListener("click", (event) => { if (event.target.id === "deal-lightbox") closePhoto(); });
    document.addEventListener("keydown", handleKeyboard);
    document.getElementById("booking-form")?.addEventListener("submit", startCheckout);
    document.getElementById("sd-check-availability")?.addEventListener("click",event=>{
      if(event.isTrusted && !checkoutBusy) trackFunnel('pay');
    });
    document.getElementById("share-deal")?.addEventListener("click", shareDeal);
    document.getElementById("save-deal")?.addEventListener("click", () => showToast("Deze favorietenfunctie koppelen we later aan je account."));
  }

  async function startCheckout(event) {
    event.preventDefault();
    if (deal.source === "provider_sync" && deal.booking_enabled !== true) return showBookingMessage("Boeken is binnenkort mogelijk.", "error");
    if (checkoutBusy) return;
    const checkin = document.getElementById("sd-checkin").value;
    const checkout = document.getElementById("sd-checkout").value;
    const guests = Number(document.getElementById("sd-guests").value || 1);
    if (!checkin || !checkout) return showBookingMessage("Kies eerst een geldige check-in- en check-outdatum.", "error");
    if (new Date(`${checkout}T00:00:00`) <= new Date(`${checkin}T00:00:00`)) return showBookingMessage("De check-outdatum moet na de check-indatum liggen.", "error");
    const button = document.getElementById("sd-check-availability");
    checkoutBusy = true;
    setFlexibleBusy(true);
    button.disabled = true; button.innerHTML = "Je wordt doorgestuurd…";
    showBookingMessage("Je wordt doorgestuurd naar de beveiligde betaalpagina…", "info");
    let failureCode = "CHECKOUT_NETWORK", failureStatus = 0;
    let journey=createBookingJourney(), journeyRequest=null;
    const compareStayTerms = mottoDecember || stayCapability?.mode === 'fixed-options';
    let acceptedStay=selectedOffer;
    let acceptedCheckoutPrice=Number(deal.deal_price||deal.price);
    try {
      const supplier = deal.source === "provider_sync";
      // The backend verifies provider=nuitee, production approval, occupancy and price.
      // Never send a supplier deal through the ordinary partner checkout.
      const request = supplier ? supplierRequest(deal.id, checkin, checkout, guests) : { deal_id: deal.id, checkin, checkout, guests };
      if (supplier && rateRef && rateRef.checkin===checkin && rateRef.checkout===checkout && rateRef.guests===guests && rateRef.until>Date.now()) request.rate_ref=rateRef.id;
      rateRef=null;
      journeyRequest=request;
      if (submittingAfterCheck) trackFunnel('autoCheckout',journey?.attempt_id);
      recordBookingJourney(journey,'started',request);
      try { window.dispatchEvent(new Event('sd:checkout-start')); } catch (_) { /* Optional measurement. */ }
      let response = supplier ? await recoverSupplierCheckout(request) : await fetch(CONFIG.checkoutEndpoint, { method: "POST", mode: "cors", credentials: "omit", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(request) });
      failureStatus = response.status;
      failureCode = response.ok ? "CHECKOUT_RESPONSE" : "CHECKOUT_HTTP";
      let responseText = await response.text();
      let data = {}; try { data = responseText ? JSON.parse(responseText) : {}; } catch { data = { message: responseText }; }
      let displayedDeal = deal;
      let acknowledgedTerms = null;
      for (let reviews = 0; supplier; reviews++) {
        const staleQuote = !mottoDecember && !['free-calendar','fixed-options'].includes(stayCapability?.mode) && response.status === 400 && ['Approved production quote required', 'No approved, margin-safe production offer is available'].includes(data?.message);
        const changed = response.ok && data?.status === 'offer_changed' && data.checkout_created === false;
        const notes = response.ok && data?.status === 'hotel_notes_review' && data.checkout_created === false;
        if (changed && stayCapability?.mode === 'fixed-options') {
          const error = checkoutCustomerError('Bekijk de actuele verblijven en kies opnieuw.', 'changed');
          error.quoteUnconfirmed = true;
          throw error;
        }
        if (!notes && !changed && !staleQuote) break;
        if (reviews >= 4) {
          await reviewHotelNotes('Het aanbod blijft wijzigen. Controleer opnieuw.', null, null, true);
          throw checkoutCustomerError('Controleer de beschikbaarheid opnieuw.', 'changed');
        }
        let ack;
        if (notes) {
          failureCode = null;
          if (typeof data.hotel_notes !== 'string' || data.hotel_notes.length > 70000 || typeof data.hotel_notes_ack !== 'string' || data.hotel_notes_ack.length > 150000) throw checkoutCustomerError('De aanvullende hotelinformatie kon niet worden geladen.');
          const offer=data.offer_review;
          if (offer && (!offer.terms || offer.terms.deal_id!==Number(deal.id) || offer.terms.currency!=='EUR' || !Number.isFinite(offer.terms.price) || offer.terms.price<=0 || !Array.isArray(offer.changes) || !Array.isArray(offer.terms.local_fees))) throw checkoutCustomerError('De actuele voorwaarden konden niet worden gecontroleerd.');
          if (compareStayTerms && offer && (!validMottoOffer(offer.terms) || !validMottoOffer(acceptedStay))) throw checkoutCustomerError('Het hotel kon de volledige voorwaarden nog niet bevestigen.');
          const previousStay = acceptedStay || acknowledgedTerms;
          const review = offer && validMottoOffer(previousStay) && validMottoOffer(offer.terms)
            ? {...offer,changes:[...mottoDifferences(previousStay, offer.terms), ...offer.changes.filter(c=>!['room','board','price','local_fees','cancellation'].includes(c.field))]}
            : offer;
          const approved = await reviewHotelNotes(data.hotel_notes,review,previousStay || {price:acceptedCheckoutPrice,room:displayedDeal.room || displayedDeal.room_type,board:displayedDeal.board,cancellation:displayedDeal.cancellation_policy});
          if(approved && compareStayTerms && offer) acceptedStay=offer.terms;
          if (!approved) {
            recordBookingJourney(journey,'cancelled',request);
            showBookingMessage('Je hebt nog niet geboekt of betaald.', 'info');
            checkoutBusy=false;setFlexibleBusy(false);button.disabled=false;button.innerHTML='Bekijk beschikbaarheid & boek <span>→</span>';
            return;
          }
          if (offer) {
            acceptedCheckoutPrice = offer.terms.price;
            acknowledgedTerms = offer.terms;
          }
          ack = data.hotel_notes_ack;
        } else {
          failureCode = null;
          const updated = await refreshedFixedDeal(request, displayedDeal, mottoDecember || ['free-calendar','fixed-options'].includes(stayCapability?.mode));
          if (!updated) {
            await reviewHotelNotes('Het hotel kan de actuele prijs en voorwaarden voor dit verblijf nog niet bevestigen.', null, null, true);
            throw checkoutCustomerError('Het actuele aanbod is nog niet bevestigd.', 'changed');
          }
          const changes = fixedDealChanges(displayedDeal, updated);
          if (changes.length && !await reviewHotelNotes('', {terms:updated, changes}, {})) {
            throw checkoutCustomerError('Je hebt de wijziging niet geaccepteerd. Er is niets betaald.', 'cancelled');
          }
          displayedDeal = updated;
          acknowledgedTerms = null;
          acceptedCheckoutPrice = Number(updated.deal_price || updated.price);
          request.expected_terms = checkoutDisplayedTerms(updated);
        }
        failureCode = 'CHECKOUT_NETWORK';
        response = await recoverSupplierCheckout(request, ack);
        failureStatus = response.status;
        failureCode = response.ok ? 'CHECKOUT_RESPONSE' : 'CHECKOUT_HTTP';
        responseText = await response.text();
        try { data = responseText ? JSON.parse(responseText) : {}; } catch { data = {}; }
      }
      if (supplier && !response.ok && response.status === 403 && data?.message === "PRODUCTION_NOT_RELEASED") {
        failureCode = null;
        // This precise entry-gate rejection happens before any order or Stripe write.
        try { sessionStorage.removeItem(supplierStorageKey(deal.id)); } catch (_) {}
        throw checkoutCustomerError("Deze hoteldeal is nog niet beschikbaar om te boeken.");
      }
      if (!response.ok) throw checkoutCustomerError("Boeken lukt op dit moment niet. Probeer het later opnieuw of neem contact op met SeasonDeals.");
      const checkoutUrl = data?.checkout_url || data?.url || data?.session_url || data?.session?.url || data?.api1?.response?.url || data?.api1?.response?.result?.url;
      failureCode = "CHECKOUT_LINK";
      if (supplier && !validSupplierCheckout(data, checkoutUrl)) throw checkoutCustomerError("De betaalpagina kon niet veilig worden bevestigd. Probeer dezelfde boeking opnieuw of neem contact op met SeasonDeals.");
      if (compareStayTerms) {
        const finalStay=data.customer_stay;
        if(!validMottoOffer(acceptedStay)||!validMottoOffer(finalStay)||finalStay.currency!=='EUR'||finalStay.price!==data.selling_price)
          throw checkoutCustomerError('De definitieve hotelvoorwaarden zijn nog niet bevestigd. Controleer het verblijf opnieuw.');
        const changes=mottoDifferences(acceptedStay,finalStay);
        if(changes.length && !await reviewHotelNotes('',{terms:finalStay,changes},acceptedStay))
          throw checkoutCustomerError('Je hebt de wijziging niet geaccepteerd. Er is niets betaald.', 'cancelled');
        acceptedCheckoutPrice=finalStay.price;
      }
      if (supplier && data.selling_price !== acceptedCheckoutPrice) {
        failureCode = "CHECKOUT_PRICE";
        throw checkoutCustomerError("De betaalpagina kon niet veilig worden bevestigd. Probeer dezelfde boeking opnieuw of neem contact op met SeasonDeals.");
      }
      if (!checkoutUrl) throw checkoutCustomerError("De betaalpagina kon niet worden geopend. Probeer het opnieuw.");
      recordBookingJourney(journey,'redirect',request);
      window.location.href = checkoutUrl;
    } catch (error) {
      if (!journeyRequest) recordBookingJourney(journey,'started',null);
      if (error.quoteUnconfirmed) { failureCode = "CHECKOUT_QUOTE_UNCONFIRMED"; failureStatus = 400; }
      if (error.quoteUnconfirmed && stayCapability?.mode === 'fixed-options') {
        await reviewHotelNotes('Dit aanbod kon niet worden bevestigd. Er is niets betaald. We controleren je gekozen verblijf opnieuw. Je kunt daarna ook een ander weekend kiezen.', null, null, true);
      }
      recordBookingJourney(journey,error.bookingStage||(failureCode?'failed':'changed'),journeyRequest,failureCode,failureStatus);
      reportCheckoutError(failureCode, failureStatus);
      console.error("SeasonDeals checkout failed:", failureCode || "offer changed");
      showBookingMessage(error.customerMessage || "Boeken lukt op dit moment niet. Probeer het later opnieuw of neem contact op met SeasonDeals.", "error");
      checkoutBusy = false;
      setFlexibleBusy(false);
      button.disabled = false; button.innerHTML = mottoDecember ? 'Verder naar betalen <span>→</span>' : 'Bekijk beschikbaarheid & boek <span>→</span>';
      if (error.quoteUnconfirmed) button.form?.dispatchEvent(new Event('sd-quote-unconfirmed'));
    }
  }

  async function refreshedFixedDeal(request, before, calendar) {
    if (calendar) return null;
    try {
      const options = {cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(45000)};
      const status = await fetch(CONFIG.dealsEndpoint.replace(/\/deals$/, '/supplier/production/availability-status'), {
        ...options,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({deal_id:request.deal_id})
      });
      if (!status.ok || (await status.json()).available !== true) return null;
      const response = await fetch(CONFIG.dealsEndpoint + '/' + encodeURIComponent(request.deal_id), options);
      if (!response.ok) return null;
      const data = await response.json(), next = data?.deal || data;
      if (Number(next?.id) !== request.deal_id || next.source !== 'provider_sync' || !isPublicDeal(next)
          || next.booking_enabled !== true || next.price_is_current === false || !(Number(next.deal_price || next.price) > 0)
          || next.travel_period_start !== before.travel_period_start || next.travel_period_end !== before.travel_period_end
          || next.max_guests !== before.max_guests || next.minimum_nights !== before.minimum_nights) return null;
      return next;
    } catch { return null; }
  }

  function fixedDealChanges(before, after) {
    const fields = [
      ['price','Online te betalen',d=>Number(d.deal_price||d.price)],
      ['room','Kamer',d=>d.room||d.room_type], ['board','Verzorging',d=>d.board],
      ['cancellation','Annuleringsvoorwaarden',d=>d.cancellation_policy],
      ['local_fees','Ter plaatse te betalen',d=>d.local_fees || []],
      ['title','Aanbieding',d=>d.title], ['short_description','Verblijf',d=>d.short_description],
      ['long_description','Omschrijving',d=>d.long_description],
      ...[['includes_breakfast','Ontbijt'],['includes_wifi','Wifi'],['includes_parking','Parkeren'],
          ['includes_late_checkout','Late check-out'],['includes_welcome_drink','Welkomstdrankje']]
        .map(([field,label])=>[field,label,d=>d[field]?'Inbegrepen':'Niet als inbegrepen vermeld'])
    ];
    return fields.map(([field,label,get])=>({field,label,before:get(before),after:get(after)}))
      .filter(change=>JSON.stringify(change.before)!==JSON.stringify(change.after));
  }

  function reviewHotelNotes(raw,offer,selectedStay=null,informationOnly=false) {
    return new Promise(resolve => {
      const plain=value=>{const decoder=document.createElement('textarea');decoder.innerHTML=String(value||'').replace(/<(?:br\s*\/?|\/p|\/div|\/li)>/gi,'\n').replace(/<[^>]*>/g,'');return decoder.value.trim();};
      const normalize=value=>plain(value).replace(/\s+/g,' ').trim();
      // Compare against the page the customer actually read, not an older supplier label.
      const displayed=selectedStay||{price:Number(deal.deal_price||deal.price),room:deal.room,board:deal.board,cancellation:deal.cancellation_policy};
      if(offer){
        const pageText=normalize(container.querySelector('.detail-content')?.textContent);
        const changes=offer.changes.map(change=>{
          const before=displayed[change.field]??change.before;
          if(change.field==='hotel_notes'){
            const oldLines=plain(change.before).split('\n').map(normalize).filter(Boolean);
            const newLines=plain(change.after).split('\n').map(normalize).filter(Boolean);
            // Optional, unselected services do not change this fixed room booking.
            // Match complete known clauses only; unknown obligations remain visible.
            const optionalInfo=value=>{
              let s=value;
              if(offer.terms.board_type==='RO')s=s.replace(/-?\s*Breakfast can be booked additionally and is offered for €\s*[\d.,]+ per person under the following conditions:\s*Up to [\d.]+ years: free of charge\s*Up to [\d.]+ years: [\d.]+%\s*From [\d.]+ years onwards: full price/gi,'');
              if((deal.facility_items||[]).some(f=>/park/i.test(f.label)&&/tegen betaling/i.test(f.detail)))s=s.replace(/-?\s*Parking spaces are available for €\s*[\d.,]+ per day\.\s*(?:=>\s*Parking garage is available\.)?/gi,'');
              // The fixed supplier checkout books adults only; no pets/extra beds are selected.
              if(deal.source==='provider_sync')s=s.replace(/-?\s*Pets are allowed\.\s*An extra charge of €\s*[\d.,]+ per pet\/day is required\./gi,'').replace(/-?\s*Children up to [\d.]+ years: free of charge in (?:baby cot or )?parents[’'] bed/gi,'').replace(/-?\s*Extra bed \(except baby cot\): €\s*[\d.,]+/gi,'').replace(/-?\s*From [\d.]+ years onwards: extra bed required \(if not included in the room category\)/gi,'');
              s=s.replace(/Please note that the hotel accepts bookings exclusively from demand partners located in the following countries: [A-Za-z ,]+\.\s*Thank you for your understanding\./g,'');
              // A full-charge early departure reminder repeats the existing policy only
              // when a 100% cancellation penalty already starts on/before check-in.
              const full=String(displayed.cancellation||'').match(/Vanaf (\d{4}-\d{2}-\d{2})[^.]*?€ 0,00 terugbetaling; € ([\d.,]+) annuleringskosten/);
              if(full&&full[1]<=(document.getElementById('sd-checkin')?.value||'')&&Number(full[2].replace(/\./g,'').replace(',','.'))===displayed.price)s=s.replace(/Early check out will attract full cancellation charge unless otherwise specified/gi,'');
              return s.trim();
            };
            const added=optionalInfo(newLines.filter(line=>!oldLines.includes(line)&&!pageText.includes(line)).join('\n'));
            const removed=oldLines.filter(line=>!newLines.includes(line));
            return {...change,before:removed.join('\n'),after:added};
          }
          return {...change,before};
        }).filter(change=>typeof change.before==='number'?change.before!==change.after:normalize(Array.isArray(change.before)?JSON.stringify(change.before):change.before)!==normalize(Array.isArray(change.after)?JSON.stringify(change.after):change.after));
        offer={...offer,changes};
        if(!changes.length){resolve(true);return;}
      }
      const form=document.getElementById('booking-form');
      const book=document.getElementById('sd-check-availability');
      const selection=form?.querySelector('.sd-week-selection:not([hidden])');
      if(!form || !book || !form.isConnected){resolve(false);return;}
      const panel=document.createElement('section');
      panel.className='sd-inline-review';
      panel.setAttribute('aria-label','Controleer je verblijf');
      panel.style.cssText='margin-top:12px;min-width:0;color:#042821;font-size:14px;line-height:1.45;overflow-wrap:anywhere';
      const notes=document.createElement('div');
      notes.style.whiteSpace='pre-wrap';
      const stayFields=['room','board','price','local_fees','cancellation'];
      const useSummary=selection && reviewStayInline && validMottoOffer(selectedStay) && validMottoOffer(offer?.terms)
        && offer.changes.some(c=>stayFields.includes(c.field));
      const stayReview=useSummary?offer:null;
      if(useSummary)offer={...offer,changes:offer.changes.filter(c=>!stayFields.includes(c.field))};
      const dutch=value=>plain(value)
        .replace(/Early check out will attract full cancellation charge unless otherwise specified/gi,'Bij eerder vertrek worden de volledige annuleringskosten berekend, tenzij anders vermeld.')
        .replace(/Breakfast can be booked additionally and is offered for/gi,'Ontbijt is optioneel bij te boeken voor')
        .replace(/per person under the following conditions:/gi,'per persoon, onder deze voorwaarden:')
        .replace(/Parking spaces are available for/gi,'Parkeren is mogelijk voor')
        .replace(/Parking garage is available/gi,'Er is een parkeergarage')
        .replace(/Pets are not allowed/gi,'Huisdieren zijn niet toegestaan')
        .replace(/Pets are allowed/gi,'Huisdieren zijn toegestaan')
        .replace(/An extra charge of/gi,'Er geldt een toeslag van')
        .replace(/per pet\/day is required/gi,'per huisdier per dag')
        .replace(/Children up to/gi,'Kinderen tot en met')
        .replace(/Up to ([\d.]+) years:/gi,'Tot en met $1 jaar:')
        .replace(/From ([\d.]+) years onwards:/gi,'Vanaf $1 jaar:')
        .replace(/years: free of charge in baby cot or parents[’'] bed/gi,'jaar: gratis in een babybedje of in het bed van de ouders')
        .replace(/years: free of charge in parents[’'] bed/gi,'jaar: gratis in het bed van de ouders')
        .replace(/Extra bed \(except baby cot\)/gi,'Extra bed (behalve een babybedje)')
        .replace(/extra bed required \(if not included in the room category\)/gi,'een extra bed is verplicht als dit niet bij het kamertype is inbegrepen')
        .replace(/Mandatory resort fee/gi,'Verplichte resorttoeslag')
        .replace(/City tax|Tourist tax/gi,'Toeristenbelasting')
        .replace(/Security deposit/gi,'Borg')
        .replace(/Non-refundable/gi,'Niet restitueerbaar')
        .replace(/Free cancellation/gi,'Gratis annuleren')
        .replace(/subject to availability/gi,'afhankelijk van beschikbaarheid')
        .replace(/on request/gi,'op aanvraag')
        .replace(/free of charge/gi,'gratis')
        .replace(/full price/gi,'volledig tarief')
        .replace(/per person/gi,'per persoon').replace(/per stay/gi,'per verblijf')
        .replace(/per night/gi,'per nacht').replace(/per day/gi,'per dag');
      const paragraph=(label,value)=>{const row=document.createElement('p'),strong=document.createElement('strong');strong.textContent=label;row.append(strong,document.createTextNode(' '+dutch(value)));notes.append(row);};
      if(offer){
        if (offer.changes.some(change => ['price', 'local_fees'].includes(change.field))) {
          const priceChange = offer.changes.find(change => change.field === 'price');
          const feeChange = offer.changes.find(change => change.field === 'local_fees');
          const currentPrice = offer.terms.deal_price ?? offer.terms.price;
          const currentFees = offer.terms.local_fees;
          const total = (price, fees) => {
            if (!Number.isFinite(price) || price <= 0 || !Array.isArray(fees) ||
                !fees.every(fee => fee?.currency === 'EUR' && Number.isFinite(fee.amount) && fee.amount >= 0)) return null;
            return (Math.round(price * 100) + fees.reduce((sum, fee) => sum + Math.round(fee.amount * 100), 0)) / 100;
          };
          const previous = total(priceChange ? priceChange.before : currentPrice, feeChange ? feeChange.before : currentFees);
          const current = total(currentPrice, currentFees);
          if (current !== null) {
            paragraph('Totaal voor je verblijf', previous !== null && previous !== current
              ? formatCurrency(previous) + ' → ' + formatCurrency(current) : formatCurrency(current));
            paragraph('Online te betalen', formatCurrency(currentPrice));
            paragraph('Ter plaatse te betalen', formatCurrency(current - currentPrice));
          }
        }
        const sentences=value=>plain(value).split(/\n+|(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ])/u).map(s=>s.trim()).filter(Boolean);
        for(const change of offer.changes){
          if(change.field==='price')paragraph(change.label+':',formatCurrency(change.before)+' → '+formatCurrency(change.after));
          else if(['room','board','cancellation'].includes(change.field)){
            const label=change.field==='room'?roomText:change.field==='board'?mealText:cancellationText;
            const oldText=plain(change.before),newText=plain(change.after);
            const before=label(oldText),after=label(newText);
            // Do not conceal a supplier change if two labels happen to translate alike.
            paragraph(change.label+':',before===after ? oldText+' → '+newText : before+' → '+after);
          }
          else {
            const rows=value=>change.field==='local_fees'?(value||[]).map(f=>f.description+' — '+formatCurrency(f.amount)):change.field==='extras'?(value||[]).map(plain):sentences(value);
            const before=rows(change.before),after=rows(change.after);
            const removed=before.filter(v=>!after.includes(v)),added=after.filter(v=>!before.includes(v));
            if(removed.length)paragraph(change.label+' — vervalt:',removed.join('\n'));
            if(added.length)paragraph(change.label+(removed.length?' — nu:':':'),added.join('\n'));
          }
        }
      }else notes.textContent=dutch(raw);
      const actions=document.createElement('div');
      actions.style.cssText='display:grid;gap:8px;margin-top:10px';
      const cancel=document.createElement('button');
      cancel.type='button';cancel.textContent=informationOnly?'Verder':'Terug';
      cancel.style.cssText='background:none;border:0;text-decoration:underline;color:#073f35;padding:9px;cursor:pointer';
      const next=document.createElement('button');
      next.type='button';next.textContent='Akkoord en naar betalen →';
      next.className='button button-primary booking-submit';
      next.style.cssText='background:#073f35!important;color:white!important;width:100%;white-space:normal';
      const restore=useSummary?reviewStayInline(selectedStay,stayReview.terms,next):null;
      const hidden=book.hidden,display=book.style.display;
      const message=document.getElementById('booking-message');
      const wasHidden=message?.hidden;
      book.hidden=true;book.style.display='none';
      if(message)message.hidden=true;
      const start=performance.now();
      const finish=accepted=>{
        if(!panel.isConnected)return;
        panel.remove();
        if(restore)restore();
        book.hidden=hidden;book.style.display=display;
        if(message)message.hidden=wasHidden;
        resolve(accepted);
      };
      cancel.addEventListener('click',()=>finish(false));
      next.addEventListener('click',()=>{if(performance.now()-start>=500)finish(true);});
      panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();finish(false);}});
      if(!informationOnly)actions.append(next);
      actions.append(cancel);
      if(notes.textContent.trim())panel.append(notes);
      panel.append(actions);
      if(selection)selection.append(panel);else book.before(panel);
      panel.tabIndex=-1;
      panel.focus({preventScroll:true});
      (selection||panel).scrollIntoView({block:'nearest',behavior:'instant'});
      if(panel.getBoundingClientRect().height>window.innerHeight)panel.scrollIntoView({block:'start',behavior:'instant'});
    });
  }

    // Best-effort technical telemetry only: no guest details, URLs, tokens or raw errors.
  // Passive diagnostics only: a failure here must never interrupt booking.
  function internalJourney() {
    try {
      const value=new URLSearchParams(location.search).get('sd_test');
      if(value==='1')sessionStorage.setItem('sd_internal_test','1');
      if(value==='0')sessionStorage.removeItem('sd_internal_test');
      return value==='1'||sessionStorage.getItem('sd_internal_test')==='1';
    } catch (_) {return new URLSearchParams(location.search).get('sd_test')==='1';}
  }
  const funnelSent=new Set();
  function trackFunnel(stage,attempt) {
    try {
      const names={photo:'deal_photo_open',options:'stay_options_view',pay:'payment_click',price:'price_change_shown',checkError:'availability_error',autoCheckout:'begin_checkout',selected:'stay_selected',checking:'availability_check',available:'availability_available',unavailable:'availability_unavailable',unknown:'availability_unknown',started:'checkout_requested',redirect:'checkout_ready',cancelled:'checkout_review_cancelled',changed:'checkout_offer_changed',failed:'checkout_failed',pending:'checkout_pending'};
      const consent=JSON.parse(localStorage.getItem('sd_cookie_consent_v1')||'null');
      if(!names[stage]||internalJourney()||consent?.version!==1||consent.analytics!==true||!Array.isArray(window.dataLayer))return;
      const key=attempt?attempt+'|'+stage:null;
      if(key&&funnelSent.has(key))return true;
      if(key)funnelSent.add(key);
      // No dates, identifiers, guest details, request keys or checkout URLs leave here.
      // gtag commands require an Arguments object; arrays are interpreted as data-layer method calls.
      (function tag(){window.dataLayer.push(arguments);})('event',names[stage],{send_to:'G-MZM1ZDERTF',page_location:location.origin+location.pathname,page_referrer:'',deal_id:Number(deal.id),item_id:'deal-'+Number(deal.id),
        ...(stage==='autoCheckout'?{items:[{item_id:'deal-'+Number(deal.id),item_category:'Hotel',quantity:1}]}:{})});
      return true;
    } catch (_) { /* Diagnostics must never interrupt a booking. */ }
  }
  // Only the internal event uses this suffix. Keep the public UTM campaign intact.
  function bookingCampaign(q,id) {
    const name=q.get('utm_campaign')||'',group=q.get('utm_content');
    if(Number(id)===281 && name==='hotel_jakarta_jan2027' && q.get('utm_source')==='google' &&
       q.get('utm_medium')==='cpc' && ['198431015170','201853822726'].includes(group))return name+'|'+group;
    return name;
  }
  function createBookingJourney() {
    try {
      const bytes=new Uint8Array(16);window.crypto.getRandomValues(bytes);
      const q=new URLSearchParams(location.search);
      return {attempt_id:Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''),deal_id:Number(deal.id),is_test:internalJourney(),source:q.get('utm_source')||'',medium:q.get('utm_medium')||'',campaign:bookingCampaign(q,deal.id)};
    } catch (_) {return null;}
  }
  function recordBookingJourney(journey,stage,request,code,http_status) {
    if(!journey)return;
    trackFunnel(stage,journey.attempt_id);
    try {
      fetch(new URL('booking-event',CONFIG.checkoutEndpoint).href,{method:'POST',mode:'cors',credentials:'omit',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({...journey,stage,request_key:request?.request_key||'',code:code||'',http_status:http_status||0})}).catch(()=>{});
    } catch (_) {}
  }

  function reportCheckoutError(code, httpStatus) {
    if (!code || !Number.isInteger(Number(deal?.id))) return;
    try {
      const endpoint = CONFIG.dealsEndpoint.replace(/\/deals$/, "/checkout-error");
      void fetch(endpoint, {method:"POST",mode:"cors",credentials:"omit",keepalive:true,
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({deal_id:Number(deal.id),code,http_status:httpStatus||0}),
        signal:AbortSignal.timeout(3000)}).catch(()=>{});
    } catch (_) {}
  }

// A back/forward-cache restore preserves JS state, including the redirect lock.
  // Restore the controls without replacing the saved request key or creating an order.
  window.addEventListener?.("pageshow", event => {
    if (!event.persisted) return;
    const wasRedirecting = checkoutBusy;
    checkoutBusy = false;
    const button = document.getElementById("sd-check-availability");
    if (button) {
      button.disabled = deal?.source === "provider_sync" && deal.booking_enabled !== true;
      button.innerHTML = "Bekijk beschikbaarheid & boek <span>→</span>";
    }
    if (wasRedirecting) showBookingMessage("Je bent terug van de betaalpagina. Controleer je e-mail of de status van je boeking voordat je opnieuw betaalt.", "info");
  });

  // Read-only date selection. An explicit server policy enables it per supplier deal.
  // This flow never calls checkout and cannot open production booking gates.
  function setFlexibleBusy(busy) {
    if(!['free-calendar','fixed-options'].includes(stayCapability?.mode))return;
    for(const id of ['sd-checkin','sd-checkout','sd-flex-price-check','sd-nights','sd-week-start']){const element=document.getElementById(id);if(element)element.disabled=busy;}
    document.querySelectorAll('.sd-week-calendar button').forEach(b=>{if(busy){b.dataset.wasDisabled=String(b.disabled);b.disabled=true;}else if(b.dataset.wasDisabled){b.disabled=b.dataset.wasDisabled==='true';delete b.dataset.wasDisabled;}});
  }

  // SD-JAKARTA-20261231. Mirror only the visible summary, including repricing
  // and a restored selection. No new availability request or checkout event.
  function showJakartaOffer(selection, quick, periodLabel, cash, arrival, departure) {
    const header=container.querySelector('.detail-heading');
    const gallery=container.querySelector('.detail-gallery');
    if (!header || !gallery || !selection || !quick) return;
    header.classList.add('sd-jakarta');
    const title=header.querySelector('h1');
    const kicker=header.querySelector('.detail-kicker');
    const benefits=document.createElement('p');
    benefits.className='sd-jk-benefits';
    title.after(benefits);
    const offer=document.createElement('div');
    offer.className='sd-jk-offer';
    offer.innerHTML=`
      <style>
        .fixed-weekend-deal .detail-heading.sd-jakarta{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:18px;padding:4px 0 24px;border:0;color:#063b32}
        .detail-heading.sd-jakarta h1{font-size:clamp(34px,4.2vw,56px);line-height:1.04;text-wrap:balance}
        .sd-jakarta .detail-kicker{display:block;margin:0 0 7px;color:#995023;letter-spacing:.1em;font-size:11px;font-weight:700}
        .sd-jk-benefits{font-size:15px;line-height:1.5;margin:10px 0 0;color:#245349;text-wrap:pretty}
        .sd-jk-offer{display:grid;grid-template-columns:auto auto;align-items:center;gap:6px 20px;font-size:14px;line-height:1.4}
        .sd-jk-offer b,.sd-jk-offer small,.sd-jk-offer strong{display:block}
        .sd-jk-offer strong{font-size:29px;line-height:1.2;font-weight:750;letter-spacing:-.03em}
        .sd-jk-offer small{font-size:12px;color:#365950}
        .sd-jk-offer button{font:inherit;cursor:pointer;border:0}
        .sd-jk-offer .sd-jk-view{background:#073f35;color:white;border-radius:12px;padding:14px 18px;font-weight:700}
        .sd-jk-offer .sd-jk-view:hover{background:#105748}
        .sd-jk-offer .sd-jk-dates{padding:6px 0;color:#165246;background:transparent;text-decoration:underline;text-underline-offset:3px;font-size:13px}
        .sd-jk-offer button:focus-visible{outline:3px solid #e86b25;outline-offset:3px}
        .sd-jk-offer>div:last-child{text-align:center}
        @media(max-width:930px){
          .fixed-weekend-deal .detail-heading.sd-jakarta{grid-template-columns:1fr;gap:14px;padding-bottom:16px}
          .sd-jk-offer{grid-template-columns:1fr auto;border-top:1px solid #dcd7ca;padding-top:12px;gap:8px}
          .sd-jk-benefits{font-size:14px;margin-top:6px}
          .sd-jk-offer .sd-jk-view{padding:12px;font-size:13px}
          .sd-jk-offer strong{font-size:26px}
        }
        @media(max-width:360px){.sd-jk-offer{grid-template-columns:1fr}.sd-jk-offer .sd-jk-view{width:100%}}
      </style>
      <div><b></b><small>Online te betalen</small><strong></strong><small></small></div>
      <div><button type="button" class="sd-jk-view">Bekijk je verblijf ↓</button><br><button type="button" class="sd-jk-dates">Andere datums en prijzen</button></div>`;
    const info=offer.querySelector('div'), view=offer.querySelector('.sd-jk-view'), dates=offer.querySelector('.sd-jk-dates');
    function go(target){
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'center',behavior:'instant'});
    }
    view.addEventListener('click',()=>go(selection.hidden ? quick.querySelector('h3') : selection));
    dates.addEventListener('click',()=>go(quick.querySelector('h3')));
    function sync(){
      const chosen=!selection.hidden && validStayDay(arrival.value) && validStayDay(departure.value);
      const room=selection.querySelector('.sd-room strong')?.textContent || '';
      const meal=selection.querySelector('.sd-room span')?.textContent.trim();
      const price=selection.querySelector('.sd-week-summary-total strong')?.textContent;
      const local=selection.querySelector('.sd-money span:last-child')?.textContent;
      const available=chosen && !!room && price?.includes('€');
      const balcony=available && /superior/i.test(room) && /balkon|balcony/i.test(room);
      const breakfast=available && meal==='Inclusief ontbijt';
      kicker.textContent=chosen && Date.parse(departure.value)-Date.parse(arrival.value)===86400000
        ? '1 nacht aan het IJ · 2 personen' : 'Aan het IJ · 2 personen';
      benefits.textContent=(balcony?'Superior kamer met balkon. ':'')+
        (breakfast?'Inclusief ontbijt, zwembad en sauna.':'Inclusief toegang tot het zwembad en de sauna.');
      info.hidden=!chosen;
      info.querySelector('b').textContent=chosen ? periodLabel(arrival.value,departure.value) : '';
      info.querySelector('small').hidden=!available;
      info.querySelector('strong').textContent=available ? price : '';
      info.querySelector('small:last-child').textContent=available
        ? (local===cash(0) ? 'Geen toeslagen bij het hotel' : 'Bekijk de kosten bij Jouw verblijf')
        : (chosen ? price || 'Controleer de prijs' : '');
      view.hidden=!chosen;
      view.nextElementSibling.hidden=!chosen;
      dates.textContent=chosen ? 'Andere datums en prijzen' : 'Bekijk beschikbare datums';
    }
    sync();
    header.append(offer);
    gallery.before(header);
    new MutationObserver(sync).observe(selection,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
  }

  async function initFreeCalendar(policy) {
    const fixedOptions=policy.mode==='fixed-options';
    const jakartaOtherStays=fixedOptions&&Number(deal.id)===281, originalRoom=deal.room;
    // Match the existing paid link only. Explicit deep links always win.
    const campaignDates=fixedOptions ? promotedStays(Number(deal.id),window.location.search) : null;
    if(!validStayPolicy(policy,Number(deal.id)))return;
    const form=document.getElementById('booking-form'),card=form?.closest('.booking-card');
    if(!form||!card)return;
    form.hidden=false;form.style.display='';card.classList.add('has-week-calendar');
    const arrival=document.getElementById('sd-checkin'),departure=document.getElementById('sd-checkout'),guests=document.getElementById('sd-guests'),book=document.getElementById('sd-check-availability');
    arrival.min=policy.start;departure.min=policy.start;arrival.removeAttribute('max');departure.removeAttribute('max');arrival.value='';departure.value='';
    guests.value=String(policy.guests);guests.disabled=true;guests.closest('label').hidden=true;guests.closest('label').style.display='none';
    const originalDates=form.querySelector('.booking-dates');originalDates.hidden=true;originalDates.style.display='none';
    const price=card.querySelector('.booking-price');price.hidden=true;price.style.display='none';
    book.disabled=true;book.hidden=true;book.style.display='none';
    const ui=document.createElement('section');ui.className='sd-week-calendar';
    ui.innerHTML=`<h2>Kies je verblijf</h2><p class="sd-week-room">${escapeHtml(roomText(deal.room))} · ${policy.guests} personen · ${escapeHtml(mealText(deal.board))}</p>
      <section class="sd-quick-stays" hidden aria-label="Snel een verblijf kiezen"><div class="sd-list-title"><h3>Snel een verblijf kiezen</h3><span>Online te betalen</span></div><p class="sd-quick-intro">Recent gecontroleerde opties</p><div class="sd-quick-list"></div></section>
      <h3 class="sd-other-dates" hidden>Liever andere datums?</h3><div class="sd-stay-dates"><label class="sd-arrival-label">Inchecken</label><label class="sd-departure-label">Uitchecken</label></div><p class="sd-date-help">Kies je aankomst- en vertrekdatum. Meerdere nachten? Kies een latere uitcheckdatum.</p>
      <label for="sd-nights">Aantal nachten</label><div class="sd-night-stepper"><button type="button" data-step="-1" aria-label="Een nacht minder">−</button><input id="sd-nights" type="number" min="1" step="1" value="1" inputmode="numeric"><button type="button" data-step="1" aria-label="Een nacht meer">+</button></div>
      <label class="sd-week-jump">Bekijk datums vanaf<input id="sd-week-start" type="date" min="${policy.start}" value="${policy.start}"></label>
      <p>Kies een aankomstdag</p><div class="sd-week-nav"><button type="button" data-week="-1" aria-label="Vorige week">‹</button><strong class="sd-week-label"></strong><button type="button" data-week="1" aria-label="Volgende week">›</button></div>
      <div class="sd-week-scroll"><div class="sd-week-days" role="group" aria-label="Aankomstdagen"></div></div>
      <div class="sd-week-legend"><span>✓ Beschikbaar</span><span>— Geen aanbod</span><span>… Nog te controleren</span></div>
      <small class="sd-week-basis"></small><p class="sd-week-status" role="status" aria-live="polite"></p><button class="sd-week-retry" type="button" hidden>Controleer resterende dagen</button>
      <div class="sd-week-selection" aria-live="polite" hidden></div><button type="button" id="sd-flex-price-check" class="button button-primary booking-submit" hidden>Controleer prijs en beschikbaarheid</button><div class="sd-week-result" role="status" aria-live="polite"></div>`;
    form.prepend(ui);
    for (const button of [book,ui.querySelector('#sd-flex-price-check')]) {
      button.style.setProperty('background','#073f35','important');
      button.style.setProperty('color','#fff','important');
    }
    ui.querySelector(".sd-arrival-label").append(arrival);ui.querySelector(".sd-departure-label").append(departure);
    const nightsInput=ui.querySelector('#sd-nights'),startInput=ui.querySelector('#sd-week-start'),days=ui.querySelector('.sd-week-days'),label=ui.querySelector('.sd-week-label'),status=ui.querySelector('.sd-week-status'),retry=ui.querySelector('.sd-week-retry'),selection=ui.querySelector('.sd-week-selection'),check=ui.querySelector('#sd-flex-price-check'),result=ui.querySelector('.sd-week-result');
    const endpoint=CONFIG.dealsEndpoint.replace(/\/deals$/,'/supplier/production/stay-options');
    const dateAdd=(day,n)=>{const d=new Date(Date.parse(day+'T00:00:00Z')+n*86400000);return Number.isFinite(d.getTime())?d.toISOString().slice(0,10):'';};
    const shortDate=new Intl.DateTimeFormat('nl-NL',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
    const dateLabel=day=>shortDate.format(new Date(day+'T00:00:00Z'));
    const periodLabel = (start,end) => {
      const format = shortDate;
      return format.formatRange(new Date(start+'T00:00:00Z'),new Date(end+'T00:00:00Z'));
    };
    const cash=new Intl.NumberFormat('nl-NL',{style:'currency',currency:'EUR'}).format;
    let generation=0,quoteGeneration=0,nights=1,start=policy.start,selected='',chosen=null,loading=false,retryAt=0,debounce,expiry,retryTimer,retries=0;
    const cache=new Map(),failures=new Set(),pendingDays=new Set();
    // Start the fallback in parallel, so an unavailable Delft offer does not add another waiting cycle.
    const fallbackPromise=delftDecember?fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({deal_id:36,stay:{checkin:promoArrival,checkout:promoDeparture,guests:2}}),signal:AbortSignal.timeout(25000)}).then(async response=>response.ok?response.json():null).catch(()=>null):Promise.resolve(null);
    async function showHotelAlternative(id) {
      if(!delftDecember)return;
      const r=await fallbackPromise;
      if(id!==quoteGeneration||!ui.isConnected||!validStayResult(r,36,promoArrival,promoDeparture,2)||r.status!=='available'||r.can_book!==true)return;
      const o=r.options.find(validMottoOffer);if(!o)return;
      const local=o.local_fees.reduce((sum,f)=>sum+Math.round(f.amount*100),0)/100;
      const card=document.createElement('div');card.className='notice';
      card.innerHTML='<h3>Wel beschikbaar: Rotterdam</h3><p>Motto by Hilton Rotterdam City Centre<br>4–5 december · 1 nacht · 2 volwassenen</p><p>'+escapeHtml(roomText(o.room))+' · '+escapeHtml(mealText(o.board))+'</p><p><strong>'+cash(o.price+local)+' totaal voor twee</strong><br>'+cash(o.price)+' online · '+cash(local)+' ter plaatse</p><p>'+formatText(cancellationText(o.cancellation))+'</p><a class="button button-primary" href="/deals/motto-by-hilton-rotterdam-city-centre-36">Bekijk dit alternatief →</a>';
      result.append(card);
      setTimeout(()=>card.remove(),Math.max(0,r.valid_until-Date.now()));
    }
    const key=d=>[d,dateAdd(d,nights),policy.guests].join('|');
    for(const r of (Array.isArray(policy.calendar_cache)?policy.calendar_cache:[]).slice(-28)){
      if(validStayDay(r?.checkin)&&validStayDay(r?.checkout)&&r.guests===policy.guests&&r.can_book===false&&validStayResult(r,Number(deal.id),r.checkin,r.checkout,policy.guests))cache.set([r.checkin,r.checkout,r.guests].join('|'),r);
    }
    const entry=d=>{const r=cache.get(key(d));return r||null;};
    const quick=ui.querySelector('.sd-quick-stays'),quickList=ui.querySelector('.sd-quick-list');
    let quickSignature='',quickTimer;
    function stayTotal(o){
      return (Math.round(o.price*100)+(o.local_fees||[]).reduce((sum,f)=>sum+Math.round(f.amount*100),0))/100;
    }
    // SD-BOEKINGSBLOK-20261228-B. Date choices show only the online payment.
    // The full price belongs with the selected stay and price-change confirmation.
    function renderStaySummary(o, placeholder='Prijs controleren') {
      const known=Array.isArray(o?.local_fees) && o.local_fees.every(f=>f && f.currency==='EUR' && Number.isFinite(f.amount) && f.amount>=0);
      const local=known?o.local_fees.reduce((sum,f)=>sum+Math.round(f.amount*100),0)/100:null;
      const stay=o && validMottoOffer(o);
      const meal=stay?mealText(o.board):'';
      const cup=/inclusief ontbijt/i.test(meal)?'<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85"><path d="M3 8h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM17 9h2a3 3 0 0 1 0 6h-2M6 2v3M10 2v3M14 2v3"/></svg>':'';
      const occupancy=nights+(nights===1?' nacht':' nachten')+' · '+policy.guests+(policy.guests===1?' persoon':' personen');
      selection.innerHTML=`
        <h3>Jouw verblijf</h3>
        ${stay?`<div class="sd-room"><strong>${escapeHtml(roomText(o.room))}</strong><span>${cup}${escapeHtml(meal)}</span></div>`:''}
        ${stay&&jakartaOtherStays&&selected!=='2027-01-22'&&o.room!==originalRoom?`<p class="sd-room-note" style="font-size:12px;line-height:1.4;margin:5px 0 0">De kamerfoto’s zijn van het oorspronkelijke kamertype.</p>`:''}
        ${policy.mode==='fixed-options'?'':'<div class="sd-occupancy">'+escapeHtml(occupancy)+'</div>'}
        <div class="sd-week-summary-dates">
          <span>Inchecken<strong>${escapeHtml(dateLabel(selected))}</strong></span>
          <span>Uitchecken<strong>${escapeHtml(dateLabel(departure.value))}</strong></span>
        </div>
        <div class="sd-prices">
          <div class="sd-week-summary-total"><span>Online te betalen</span><strong>${escapeHtml(o?cash(o.price):placeholder)}</strong></div>
          ${o?`<div class="sd-money"><span>Bij het hotel te betalen</span><span>${known?escapeHtml(cash(local)):'Nog te controleren'}</span></div>`:''}
          ${known && local>0?`<div class="sd-money sd-stay-total"><span>Totaal verblijf</span><span>${escapeHtml(cash(stayTotal(o)))}</span></div>`:''}
        </div>
        ${stay?stayCancellation(o):''}`;
      selection.hidden=false;
    }
    function quickOptions(){
      const now=Date.now();
      if (policy.mode === 'fixed-options') return orderedStays(policy.options,campaignDates).map(option => {
        const row = cache.get([option.checkin,option.checkout,policy.guests].join('|'));
        const observed = row?.price_checked_at || row?.checked_at;
        const expires = Date.parse(option.checkin+'T00:00:00Z')+86400000;
        // Do not permanently lock a Jakarta date on an old negative supplier result.
        if(jakartaOtherStays&&row?.status==='unavailable'&&now-observed>=600000)return {...option,guests:policy.guests,options:[]};
        return observed<=now && now<expires ? row : {...option,guests:policy.guests,options:[]};
      });
      return Array.from(cache.values()).filter(r=>[33,36,41,52,83].includes(Number(deal.id))&&r.status==='available'&&r.checkin>=policy.start&&r.checkout>r.checkin&&r.guests===policy.guests&&Number.isFinite(r.options?.[0]?.price)&&r.options[0].price>0&&Array.isArray(r.options[0].local_fees)&&Number.isFinite(r.price_checked_at||r.checked_at)&&(r.price_checked_at||r.checked_at)<=now&&now-(r.price_checked_at||r.checked_at)<600000)
        .sort((a,b)=>a.checkin.localeCompare(b.checkin)||a.checkout.localeCompare(b.checkout)).slice(0,3);
    }
    function renderQuickStays(){
      clearTimeout(quickTimer);const options=quickOptions();
      quick.hidden=!options.length;ui.querySelector('.sd-other-dates').hidden=fixedOptions||!options.length;
      const signature=JSON.stringify(options.map(r=>[r.checkin,r.checkout,r.status,r.options[0],selected===r.checkin&&departure.value===r.checkout,checkoutBusy]));
      if(signature!==quickSignature){quickSignature=signature;quickList.innerHTML=options.map(r=>{const o=r.options[0],count=Math.round((Date.parse(r.checkout)-Date.parse(r.checkin))/86400000),active=selected===r.checkin&&departure.value===r.checkout;
        const price=o?escapeHtml(cash(o.price)):(r.status==='unavailable'?'Uitverkocht':'Prijs bekijken');
        return `<button type="button" class="sd-quick-option ${active?'is-selected':''}" data-quick-arrival="${r.checkin}" data-quick-departure="${r.checkout}" aria-pressed="${active}" ${checkoutBusy||r.status==='unavailable'?'disabled':''}>
          <span><strong>${periodLabel(r.checkin,r.checkout)}</strong><small>${count} ${count===1?'nacht':'nachten'} · ${policy.guests} ${policy.guests===1?'persoon':'personen'}</small></span>
          <span class="sd-quick-price"><strong>${price}</strong></span>
          <span class="sd-mark" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12l4 4L19 6"/></svg></span></button>`;
      }).join('');
        if(fixedOptions) observeStayView(quickList.querySelector('[data-quick-arrival]'));
      }
      if(options.length&&!fixedOptions)quickTimer=setTimeout(()=>{if(ui.isConnected)renderQuickStays();},Math.max(100,Math.min(...options.map(r=>(r.price_checked_at||r.checked_at)+600000-Date.now()))+25));
    }
    // SD-VIEW-20261215. Only prepare a read-only rate, never a prebook.
    function connectCheckout() {
      if (navigator.connection?.saveData || document.querySelector('link[rel="preconnect"][href="https://checkout.stripe.com"]')) return;
      const link=document.createElement('link');
      link.rel='preconnect';
      link.href='https://checkout.stripe.com';
      document.head.appendChild(link);
    }
    // Never submit an order or start a payment here. The checkout still revalidates.
    let warmTimer, warmQuote;
    let priceVisibleAt=0;
    // SD-BOEKINGSBLOK-20261228-C. Reuse the current stay and button for all changes.
    function showStayChanges(before,after,button) {
      const changes=mottoDifferences(before,after);
      const fields=changes.filter(c=>!['price','local_fees'].includes(c.field));
      const notice=document.createElement('div');
      notice.className='sd-stay-changes';
      notice.setAttribute('role','status');
      notice.style.cssText='font-size:13px;line-height:1.45;margin:8px 0;overflow-wrap:anywhere';
      const previous=stayTotal(before),total=stayTotal(after);
      const messages=[];
      if (fields.length) messages.push('Gewijzigd: '+fields.map(c=>c.label.toLowerCase()).join(', ')+'.');
      if (previous!==total) messages.push('Totaalprijs gewijzigd van '+cash(previous)+' naar '+cash(total)+'.');
      else if (before.price!==after.price) messages.push('De verdeling tussen online en ter plaatse betalen is gewijzigd.');
      else if (changes.some(c=>c.field==='local_fees')) messages.push('De lokale kosten zijn aangepast.');
      notice.textContent=messages.join(' ');
      if (fields.length) {
        const details=document.createElement('details'),label=document.createElement('summary');
        label.textContent='Bekijk de verschillen';
        label.style.cursor='pointer';
        details.append(label);
        for (const change of changes) {
          if (change.field==='price') continue;
          const line=document.createElement('p');
          const format=change.field==='room'?roomText:change.field==='board'?mealText:change.field==='cancellation'?cancellationText:
            fees=>fees.map(f=>feeText(f.description)+' '+cash(f.amount)).join(', ')||cash(0);
          const old=format(change.before),now=format(change.after);
          line.textContent=change.label+': '+(old===now && typeof change.before==='string'?change.before+' → '+change.after:old+' → '+now);
          details.append(line);
        }
        notice.append(details);
      }
      selection.querySelector('.sd-prices').after(notice);
      button.textContent='Akkoord en naar betalen →';
      priceVisibleAt=performance.now();
      if(changes.some(c=>c.field==='price'||c.field==='local_fees'))trackFunnel('price');
    }
    // A later hotel response can also change the final stay. Render it in place
    // while checkout is paused, restoring the selection on back or expiry.
    reviewStayInline=(before,after,button)=>{
      const original=Array.from(selection.childNodes);
      renderStaySummary(after);
      showStayChanges(before,after,button);
      return ()=>selection.replaceChildren(...original);
    };
    // SD-REUSE-20261215. Keep five seconds for transfer and the final hotel check.
    function reuseUntil(r) {
      return Math.min(r.valid_until,r.checked_at+60000)-5000;
    }
    function freshQuote(answer,day) {
      return answer && answer.status==='available' && answer.can_book===true &&
        !answer.cached && !answer.indicative && answer.checked_at<=Date.now() &&
        reuseUntil(answer)>Date.now() &&
        validStayResult(answer,Number(deal.id),day,departure.value,policy.guests);
    }
    let stopPreview=()=>{};
    function prepareChoice(row,preview=false) {
      stopPreview();
      connectCheckout();
      clearTimeout(warmTimer);
      const signature = key(row.checkin);
      if (warmQuote?.signature === signature && (!warmQuote.done || Date.now()<warmQuote.until)) return;
      warmQuote = null;
      warmTimer = setTimeout(() => {
        if (document.hidden || !ui.isConnected || checkoutBusy || check.disabled ||
            selected !== row.checkin || key(selected) !== signature || departure.value !== row.checkout) return;
        if (preview) {
          // Limit speculative lookups across reloads. Storage blocked? Wait for a user action.
          try {
            const tag='sd-week-preview:'+deal.id;
            if (Date.now()-Number(sessionStorage.getItem(tag)||0)<60000) return;
            sessionStorage.setItem(tag,String(Date.now()));
          } catch (_) { return; }
        }
        const active=warmQuote={signature, until:0, pending:request(selected,false).catch(()=>null)};
        active.pending.then(answer=>{
          active.done=true;
          if(active!==warmQuote || !ui.isConnected || checkoutBusy || check.disabled || check.hidden ||
             selected!==row.checkin || key(selected)!==signature || !freshQuote(answer,selected)) return;
          active.until=reuseUntil(answer);
          const before=entry(selected)?.options?.[0], after=answer.options[0];
          if (!validMottoOffer(before) || !validMottoOffer(after)) return;
          const changes=mottoDifferences(before,after);
          if (!changes.length) return;
          const details=result.innerHTML;
          cache.set(signature,answer);
          selectDay(selected);
          result.innerHTML=details;
          showStayChanges(before,after,check);
        });
      },0);
    }
    async function selectedQuote(day, generationAtClick) {
      clearTimeout(warmTimer);
      stopPreview();
      if (fixedOptions) connectCheckout();
      const candidate = warmQuote;
      warmQuote = null;
      if (candidate?.signature === key(day)) {
        const answer = await candidate.pending;
        if (generationAtClick!==quoteGeneration || !ui.isConnected) return null;
        if (freshQuote(answer,day)) return answer;
      }
      return request(day,false);
    }
    quickList.addEventListener('click',e=>{
      const button=e.target.closest('[data-quick-arrival]');if(!button||button.disabled||checkoutBusy)return;
      const r=quickOptions().find(r=>r.checkin===button.dataset.quickArrival&&r.checkout===button.dataset.quickDeparture);
      if(!r){renderQuickStays();return;}
      if (e.isTrusted) { stopPreview(); trackFunnel('selected'); }
      nights=Math.round((Date.parse(r.checkout)-Date.parse(r.checkin))/86400000);nightsInput.value=String(nights);start=r.checkin;startInput.value=start;
      selectDay(r.checkin);
      if (!fixedOptions) { check.click(); return; }
      check.textContent = r.status === 'available' ? 'Verder naar betalen →' : 'Controleer beschikbaarheid';
      if (r.status === 'unavailable') check.disabled = true;
      // Preselecting the advertised date also fires a click. Only scroll for a visitor's choice.
      if (e.isTrusted && !check.disabled && (window.matchMedia('(max-width: 760px)').matches || check.getBoundingClientRect().bottom > window.innerHeight - 24)) {
        selection.scrollIntoView({block:'center',behavior:'instant'});
        check.style.scrollMarginBottom='32px';
        check.scrollIntoView({block:'nearest',behavior:'instant'});
      }
      const offer = r.options?.[0];
      if (offer && validMottoOffer(offer)) {
        if (e.isTrusted && r.status==='available') prepareChoice(r);
        // Conditions already visible in the selected stay above the button.
      }
    });
    function clearQuote(){quoteGeneration++;chosen=null;selectedOffer=null;rateRef=null;clearTimeout(expiry);book.hidden=true;book.style.display='none';book.disabled=true;result.textContent='';showBookingMessage('','info');}
    function clearSelection(){clearQuote();selected='';arrival.value='';departure.value='';selection.hidden=true;check.hidden=true;check.disabled=false;}
    function renderDays(){
      renderQuickStays();
      if(fixedOptions)return;
      label.textContent=dateLabel(start)+' – '+dateLabel(dateAdd(start,6));
      ui.querySelector('[data-week="-1"]').disabled=start<=policy.start||checkoutBusy;
      ui.querySelector('[data-step="-1"]').disabled=nights<=1||checkoutBusy;
      ui.querySelector('.sd-week-basis').textContent=`Online te betalen voor ${nights} ${nights===1?'nacht':'nachten'} · ${policy.guests} ${policy.guests===1?'persoon':'personen'}. Indicatieve prijzen.`;
      days.innerHTML=Array.from({length:7},(_,i)=>{const d=dateAdd(start,i),r=entry(d),available=r?.status==='available',unavailable=r?.status==='unavailable',weekday=new Intl.DateTimeFormat('nl-NL',{weekday:'short',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z')),amount=available?cash(r.options[0].price):unavailable?'—':pendingDays.has(key(d))?'Laden':failures.has(key(d))?'Opnieuw':'…';
        return `<button type="button" class="sd-week-day ${available?'is-available':unavailable?'is-unavailable':'is-unknown'} ${selected===d?'is-selected':''}" data-day="${d}" aria-pressed="${selected===d}" aria-label="${escapeAttribute(weekday+' '+dateLabel(d)+', '+(available?amount+' online te betalen':unavailable?'geen passend aanbod':pendingDays.has(key(d))?'prijs ophalen':failures.has(key(d))?'controle niet gelukt':'nog te controleren'))}" ${unavailable&&r.valid_until>Date.now()||checkoutBusy?'disabled':''}><span>${weekday}</span><strong>${Number(d.slice(-2))}</strong><small>${amount}</small>${available?'<span class="sd-week-tick" aria-hidden="true">✓</span>':''}</button>`;
      }).join('');
    }
    async function request(d,calendar){
      const end=dateAdd(d,nights),response=await fetch(endpoint,{method:'POST',mode:'cors',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({deal_id:Number(deal.id),stay:{checkin:d,checkout:end,guests:policy.guests,calendar,...(fixedOptions && !calendar ? {handoff:true} : {})}}),signal:AbortSignal.timeout(45000)});
      if(!response.ok)throw Error('De controle is niet gelukt. Probeer het opnieuw.');
      const r=await response.json();
      if(!validStayResult(r,Number(deal.id),d,end,policy.guests))throw Error('De beschikbaarheid kon niet worden bevestigd.');
      if(r.options.some(o=>!Array.isArray(o.local_fees)||o.local_fees.some(f=>f.currency!=='EUR'||!Number.isFinite(f.amount)||f.amount<0||typeof f.description!=='string')))throw Error('De lokale kosten konden niet worden bevestigd.');
      return r;
    }
    function stopRetry(){clearTimeout(retryTimer);retryTimer=null;}
    function progress(){const done=Array.from({length:7},(_,i)=>entry(dateAdd(start,i))).filter(Boolean).length;status.textContent=`${done} van 7 dagen gecontroleerd. Prijzen ophalen… Dit kan even duren.`;}
    function resumeAfterWait(id){
      stopRetry();if(id!==generation||!ui.isConnected||document.hidden)return;
      const seconds=Math.max(0,Math.ceil((retryAt-Date.now())/1000));
      if(seconds){status.textContent=`De prijscontrole is tijdelijk druk. We gaan automatisch verder over ${seconds} seconden.`;retryTimer=setTimeout(()=>resumeAfterWait(id),1000);}
      else if(retries<2){retries++;loadWeek();}
      else{status.textContent='De prijzen konden nog niet worden bevestigd. Kies een dag voor een losse prijscontrole of probeer opnieuw.';retry.hidden=false;}
    }
    async function loadWeek(){
      if(fixedOptions)return;
      stopRetry();const id=++generation;loading=true;retry.hidden=true;progress();
      let waiting=false,nextDay=0;
      async function worker(){while(nextDay<7){const i=nextDay++;
        if(id!==generation||checkoutBusy||!ui.isConnected||document.hidden)break;
        const d=dateAdd(start,i);if(entry(d)&&['available','unavailable'].includes(entry(d).status))continue;
        if(Date.now()<retryAt){waiting=true;break;}
        pendingDays.add(key(d));failures.delete(key(d));renderDays();
        try{const r=await request(d,true);if(id!==generation||!ui.isConnected)return;
          if(r.status==='available'||r.status==='unavailable'){cache.set(key(d),r);if(cache.size>84)cache.delete(cache.keys().next().value);}
          if(!['available','unavailable'].includes(r.status))failures.add(key(d));
          if(r.retry_after){retryAt=Date.now()+Math.min(60,r.retry_after)*1000;waiting=true;break;}
        }catch{if(id!==generation)return;waiting=true;failures.add(key(d));}
        finally{pendingDays.delete(key(d));}
        renderDays();progress();
      }}
      await Promise.all([worker(),worker()]);
      if(id!==generation||!ui.isConnected)return;
      loading=false;renderDays();const pending=Array.from({length:7},(_,i)=>entry(dateAdd(start,i))).some(r=>!r||!['available','unavailable'].includes(r.status));
      retry.hidden=!pending;status.textContent=pending?(waiting?'Nog niet alle dagen zijn bevestigd. Je kunt een dag kiezen of de resterende dagen later controleren.':'Kies een dag om deze te controleren.'):'Kies een groene dag. Prijzen en beschikbaarheid kunnen wijzigen.';
      status.textContent=pending?'Sommige prijzen zijn nog niet bevestigd. Kies een dag voor een losse controle.':'Laatst opgehaalde prijzen en beschikbaarheid. Controleer je keuze voor de actuele prijs.';
      if(pending&&Date.now()<retryAt)resumeAfterWait(id);
      else if(pending&&waiting){status.textContent='Een prijscontrole is niet gelukt. Kies een dag of probeer opnieuw.';}

    }
    function changeWeek(){
      if(checkoutBusy)return;stopRetry();retries=0;pendingDays.clear();const previous=selected;generation++;loading=false;clearSelection();clearTimeout(debounce);
      const n=Number(nightsInput.value),d=startInput.value;
      if(!Number.isSafeInteger(n)||n<1||!validStayDay(d)||d<policy.start||!validStayDay(dateAdd(d,n))||!validStayDay(dateAdd(d,6))){days.innerHTML='';status.textContent='Kies een geldig aantal nachten en een datum vanaf vandaag.';retry.hidden=true;return;}
      nights=n;start=d;renderDays();if(previous)selectDay(previous);debounce=setTimeout(loadWeek,450);
    }
    nightsInput.addEventListener('input',changeWeek);startInput.addEventListener('change',changeWeek);
    ui.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>{if(checkoutBusy)return;nightsInput.value=String(Math.max(1,Number(nightsInput.value||1)+Number(b.dataset.step)));changeWeek();}));
    ui.querySelectorAll('[data-week]').forEach(b=>b.addEventListener('click',()=>{if(checkoutBusy)return;const d=dateAdd(start,7*Number(b.dataset.week));startInput.value=d<policy.start?policy.start:d;changeWeek();}));
    retry.addEventListener('click',()=>{if(checkoutBusy||loading)return;retries=0;failures.clear();if(Date.now()<retryAt){status.textContent=`Probeer opnieuw over ${Math.ceil((retryAt-Date.now())/1000)} seconden. Je kunt wel een dag kiezen.`;return;}for(const [k,r] of cache){if(r.valid_until<=Date.now())cache.delete(k);}loadWeek();});
    function selectDay(day){stopRetry();pendingDays.clear();generation++;loading=false;clearTimeout(debounce);clearQuote();selected=day;arrival.value=selected;departure.min=dateAdd(selected,1);departure.value=dateAdd(selected,nights);const r=entry(selected),o=r?.status==='available'?r.options[0]:null;
      renderStaySummary(o);
      check.hidden=false;check.disabled=false;check.textContent='Controleer prijs en beschikbaarheid';status.textContent='Controleer je keuze voor de actuele prijs en voorwaarden.';renderDays();
    }
    days.addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b||b.disabled||checkoutBusy)return;if(e.isTrusted)trackFunnel('selected');selectDay(b.dataset.day);});
    if(!fixedOptions) observeStayView(days);
    function changeDates(event){
      if(checkoutBusy)return;stopRetry();retries=0;pendingDays.clear();generation++;loading=false;clearTimeout(debounce);clearQuote();selected='';selection.hidden=true;check.hidden=true;check.disabled=false;
      const a=arrival.value,b=departure.value;departure.min=validStayDay(a)?dateAdd(a,1):policy.start;
      if(validStayDay(a)&&a>=policy.start&&validStayDay(dateAdd(a,6))){start=a;startInput.value=a;renderDays();}
      if(!validStayDay(a)||a<policy.start||!validStayDay(b)||b<=a){status.textContent='Kies een incheckdatum en een uitcheckdatum die daarna ligt.';return;}
      if(event?.isTrusted)trackFunnel('selected');
      nights=Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000);nightsInput.value=String(nights);start=a;startInput.value=a;selectDay(a);debounce=setTimeout(loadWeek,450);
    }
    function changeArrival(event){
      if(checkoutBusy)return;
      const a=arrival.value;
      if(validStayDay(a)&&a>=policy.start){
        if(selected===a&&departure.value===dateAdd(a,nights))return;
        departure.value=dateAdd(a,nights);
      }
      changeDates(event);
    }
    function changeDeparture(event){if(selected===arrival.value&&departure.value===dateAdd(selected,nights))return;changeDates(event);}
    for(const event of ['input','change']){arrival.addEventListener(event,changeArrival);departure.addEventListener(event,changeDeparture);}
    check.addEventListener('click',async event=>{
      if(checkoutBusy||!selected)return;
      const updated=check.textContent==='Akkoord en naar betalen →';
      if (updated && performance.now()-priceVisibleAt<500) return;
      if(event.isTrusted && fixedOptions && (updated || check.textContent==='Verder naar betalen →')) trackFunnel('pay');
      trackFunnel('checking');
      const displayedOption = fixedOptions ? entry(selected)?.options?.[0] : null;
      const continueToPayment = fixedOptions && validMottoOffer(displayedOption) && (updated || check.textContent === 'Verder naar betalen →');
      stopRetry();pendingDays.clear();generation++;loading=false;clearTimeout(debounce);clearQuote();const id=quoteGeneration,d=selected;check.disabled=true;result.textContent='Prijs ophalen… Even geduld a.u.b.';
      try{const r=await selectedQuote(d,id);if(id!==quoteGeneration||!ui.isConnected)return;
        trackFunnel(['available','unavailable'].includes(r.status)?r.status:'unknown');
        if(r.status!=='available'){
          if(fixedOptions&&r.status==='unavailable'){
            cache.set(key(d),r);
            renderStaySummary(null,'Uitverkocht');
            renderQuickStays();
          }
          result.textContent=r.status==='unavailable'?(mottoDecember?'Geen kamer beschikbaar voor 4–5 december.':'Uitverkocht. Kies een ander verblijf.'):'Probeer het over een moment opnieuw.';await showHotelAlternative(id);return;}
        const o=mottoDecember ? r.options.find(validMottoOffer) : r.options[0];
        if (!o || ((mottoDecember || fixedOptions) && (r.can_book !== true || !validMottoOffer(o)))) {
          result.textContent='Er is geen bevestigd verblijf beschikbaar voor deze datums.'; await showHotelAlternative(id); return;
        }
        chosen=r;cache.set(key(d),r);renderDays();
        if(mottoDecember || fixedOptions)selectedOffer=o;
        if(fixedOptions && !r.cached && !r.indicative && typeof r.rate_ref==="string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(r.rate_ref)) rateRef={id:r.rate_ref,checkin:r.checkin,checkout:r.checkout,guests:r.guests,until:reuseUntil(r)};
        renderStaySummary(o);
        deal={...deal,price:o.price,deal_price:o.price,room:o.room,board:o.board,cancellation_policy:o.cancellation,travel_period_start:r.checkin,travel_period_end:r.checkout,minimum_nights:r.nights,booking_enabled:true};
        result.innerHTML=mottoDecember && delftDecember && o.room !== 'Comfort Room'
          ? '<p class="notice"><strong>Beschikbaar alternatief in hetzelfde hotel</strong><br>We konden de comfortkamer niet bevestigen. Je kunt hieronder deze andere kamer kiezen voor dezelfde datums. De foto’s hierboven tonen de oorspronkelijke Comfort Room.</p>' : '';
        check.hidden=true;book.hidden=false;book.style.display='';book.disabled=false;book.innerHTML='Verder naar betalen <span>→</span>';
        if (continueToPayment) {
          const changes = mottoDifferences(displayedOption,o);
          // Never advance automatically after any material change.
          if (changes.length) {
            showStayChanges(displayedOption,o,book);
            selection.scrollIntoView({block:'nearest',behavior:'instant'});
            book.focus({preventScroll:true});
            book.scrollIntoView({block:'nearest',behavior:'instant'});
          } else {
            if (id===quoteGeneration && r.valid_until>Date.now()) {
              // No click on the hidden submit button: Webflow's click handler won't see requestSubmit.
              submittingAfterCheck=true;
              try { form.requestSubmit(book); } finally { submittingAfterCheck=false; }
            }
          }
        }
        expiry=setTimeout(()=>{if(id===quoteGeneration&&!checkoutBusy){clearQuote();check.hidden=false;check.disabled=false;result.textContent='Controleer de prijs opnieuw om verder te gaan.';}},Math.max(0,r.valid_until-Date.now()));
      }catch(e){if(id===quoteGeneration){trackFunnel('checkError');result.textContent=fixedOptions?'Probeer het over een moment opnieuw.':e.message;await showHotelAlternative(id);}}
      finally{if(id===quoteGeneration)check.disabled=fixedOptions&&entry(selected)?.status==='unavailable';}
    });
    form.addEventListener('submit',e=>{if(book.textContent==='Akkoord en naar betalen →' && performance.now()-priceVisibleAt<500){e.preventDefault();e.stopImmediatePropagation();return;}if(!chosen||chosen.checkin!==arrival.value||chosen.checkout!==departure.value||chosen.valid_until<=Date.now()){e.preventDefault();e.stopImmediatePropagation();clearQuote();check.hidden=false;result.textContent='Controleer eerst de actuele prijs voor je gekozen verblijf.';}},true);
    renderDays();
    if (mottoDecember || fixedOptions) {
      form.addEventListener('sd-quote-unconfirmed', () => {
        clearQuote();
        check.hidden=false; check.disabled=false;
        check.textContent='Controleer prijs en beschikbaarheid';
        result.textContent='Controleer de kamer en de prijs opnieuw.';
        if (fixedOptions) {
          renderQuickStays();
          // Recheck only; never submit checkout or accept changed terms automatically.
          check.click();
        }
      });
    }
    if (mottoDecember) {
      for (const node of ui.children) {
        if (![selection,check,result].includes(node)) node.style.display='none';
      }
      if (policy.guests !== 2 || policy.start > promoArrival) {
        result.textContent='Dit arrangement is niet beschikbaar.'; return;
      }
      selectDay(promoArrival);
      arrival.readOnly=true; departure.readOnly=true;
      selection.querySelector('h3').textContent='4–5 december · 2 volwassenen';
      check.click();
      return;
    }
    if(fixedOptions){
      for(const node of ui.children)if(![quick,selection,check,result].includes(node))node.style.display='none';
      quick.querySelector('h3').textContent='Beschikbare verblijven';
      quick.querySelector('.sd-quick-intro').hidden=true;
      arrival.readOnly=true;departure.readOnly=true;renderQuickStays();
      const rows=quickOptions();
      const initial = campaignDates ? promotedChoice(rows,campaignDates) : initialFixedStay(rows, window.location.search);
      const available = initial?.status==='available' ? initial : null;
      const firstOption = initial && Array.from(quickList.querySelectorAll('[data-quick-arrival]')).find(el=>
        el.dataset.quickArrival===initial.checkin && el.dataset.quickDeparture===initial.checkout);
      if(firstOption)firstOption.click();
      else {
        clearSelection();
        const notice=quick.querySelector('.sd-quick-intro');
        notice.hidden=false;
        notice.textContent=campaignDates?'De geadverteerde datums zijn niet beschikbaar. Kies een ander verblijf.':'Deze datumcombinatie is niet beschikbaar. Kies een ander verblijf.';
      }
      if (Number(deal.id)===281 && policy.guests===2) {
        showJakartaOffer(selection,quick,periodLabel,cash,arrival,departure);
      }
      // One look-up only after a sustained view of the selected weekend.
      if (available && validMottoOffer(available.options?.[0]) && typeof IntersectionObserver==='function'
          && !navigator.connection?.saveData && !/^(slow-)?2g$/.test(navigator.connection?.effectiveType||'')) {
        let dwell;
        const observer=new IntersectionObserver(entries=>{
          clearTimeout(dwell);
          if (entries[entries.length-1]?.intersectionRatio<0.5 || document.hidden) return;
          dwell=setTimeout(()=>{
            if (!ui.isConnected || document.hidden || check.hidden || check.disabled || checkoutBusy ||
                selected!==available.checkin || departure.value!==available.checkout || warmQuote) return;
            prepareChoice(available,true);
          },600);
        },{threshold:0.5});
        stopPreview=()=>{clearTimeout(dwell);observer.disconnect();stopPreview=()=>{};};
        observer.observe(firstOption||quickList);
      }
      // Keyboard and pointer intent also work when the observer isn't available.
      function prepareDefault(e) {
        if (!e.isTrusted || check.disabled || check.hidden || !selected || checkoutBusy ||
            (e.type==='pointerenter' && e.pointerType!=='mouse')) return;
        const row=entry(selected);
        if (row?.status==='available' && validMottoOffer(row.options?.[0])) prepareChoice(row);
      }
      check.addEventListener('pointerenter',prepareDefault);
      check.addEventListener('focus',prepareDefault);
      return;
    }
    // Only search when the booking panel is visible, once; never poll in the background.
    if(typeof IntersectionObserver==='function'){const observer=new IntersectionObserver(entries=>{if(!ui.isConnected){observer.disconnect();return;}if(entries.some(e=>e.isIntersecting)){observer.disconnect();if(!selected&&!loading)loadWeek();}},{rootMargin:'0px'});observer.observe(ui);}else loadWeek();
  }

  async function initStayChoice(knownPolicy) {
    if(['free-calendar','fixed-options'].includes(knownPolicy?.mode))return initFreeCalendar(knownPolicy);
    if (deal.source !== 'provider_sync') return;
    const endpoint = CONFIG.dealsEndpoint.replace(/\/deals$/, '/supplier/production/stay-options');
    const request = async stay => {
      const response = await fetch(endpoint, {method:'POST',mode:'cors',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({deal_id:Number(deal.id),stay}),signal:AbortSignal.timeout(45000)});
      if (!response.ok) throw new Error('De beschikbaarheid kon niet worden gecontroleerd. Probeer opnieuw.');
      return response.json();
    };
    let policy;
    try { policy = knownPolicy || await request(null); } catch { return; }
    if (!validStayPolicy(policy, Number(deal.id))) return;
    const oldForm = document.getElementById('booking-form');
    if (!oldForm) return;
    oldForm.hidden = true;
    const card = oldForm.closest('.booking-card');
    card.querySelector('.booking-price').hidden = true;
    const section = document.createElement('section');
    section.className = 'flexible-stay';
    section.innerHTML = `<h2>Kies jouw verblijf</h2><p>${policy.min_nights}–${policy.max_nights} nachten voor ${policy.guests} personen. De totaalprijs en voorwaarden worden voor je datums gecontroleerd.</p><p>Verblijfsperiode: ${escapeHtml(policy.start)} t/m ${escapeHtml(policy.end)} (uitchecken).</p><form class="booking-form"><div class="booking-dates"><label>Aankomst<input name="arrival" type="date" required min="${policy.start}" max="${policy.end}"></label><label>Vertrek<input name="departure" type="date" required min="${policy.start}" max="${policy.end}"></label></div><button class="button button-primary booking-submit" type="submit">Bekijk prijs en beschikbaarheid</button></form><div class="stay-results" role="status" aria-live="polite"></div>`;
    oldForm.before(section);
    const form=section.querySelector('form'),arrival=form.elements.arrival,departure=form.elements.departure,button=form.querySelector('button'),output=section.querySelector('.stay-results');
    let generation=0, expiry;
    const invalidate=()=>{generation++;clearTimeout(expiry);output.textContent='';button.disabled=false;};
    form.addEventListener('input',invalidate);
    form.addEventListener('submit',async event=>{
      event.preventDefault();invalidate();
      const checkin=arrival.value,checkout=departure.value;
      if(!validStayDates(policy,checkin,checkout)) {output.textContent='Kies geldige datums binnen de aangeboden periode en verblijfsduur.';return;}
      const id=generation;
      button.disabled=true;output.textContent='Actuele beschikbaarheid en totaalprijs ophalen…';
      try {
        const result=await request({checkin,checkout,guests:policy.guests});
        if(id!==generation)return;
        if(!validStayResult(result,Number(deal.id),checkin,checkout,policy.guests))throw new Error('Het antwoord past niet bij je gekozen verblijf. Controleer opnieuw.');
        if(result.status!=='available'){output.textContent=result.status==='unavailable'?'Geen passend aanbod voor deze datums. Kies andere datums.':'De prijs of beschikbaarheid is nog niet bevestigd. Probeer opnieuw.';return;}
        output.innerHTML=`<p><strong>${result.nights} ${result.nights===1?'nacht':'nachten'} · ${policy.guests} personen</strong></p>`+result.options.map(o=>`<div class="policy-card"><strong>${escapeHtml(formatCurrency(o.price))} totaal</strong><p>${escapeHtml(roomText(o.room))} · ${escapeHtml(mealText(o.board))}</p><p>${formatText(cancellationText(o.cancellation))}</p></div>`).join('')+'<p>Boeken is binnenkort mogelijk. Dit is een actuele prijscontrole, geen reservering.</p>';
        if (continueToPayment) {
          const changes = mottoDifferences(displayedOption,o);
          if (changes.length && !await reviewHotelNotes('',{terms:o,changes},displayedOption)) return;
          if (id===quoteGeneration && r.valid_until>Date.now()) form.requestSubmit(book);
        }
        expiry=setTimeout(()=>{if(id===generation){output.textContent='Deze prijscontrole is verlopen. Controleer opnieuw voor een actuele prijs.';}},Math.max(0,result.valid_until-Date.now()));
      } catch(error){if(id===generation)output.textContent=error.message;}
      finally {if(id===generation)button.disabled=false;}
    });
  }
  function promotedStays(id,query) {
    if(id!==229) return null;
    const q=new URLSearchParams(query);
    if(q.has('checkin') || q.has('checkout')) return null;
    for(const [key,value] of Object.entries({utm_source:'meta',utm_medium:'paid_social',utm_campaign:'hotel_zilt_jan2027'})){
      if(q.getAll(key).length!==1 || q.get(key)!==value) return null;
    }
    return ['2027-01-09/2027-01-10','2027-01-22/2027-01-23'];
  }
  function orderedStays(options,dates) {
    if(!dates) return options;
    const rank=o=>{const i=dates.indexOf(o.checkin+'/'+o.checkout);return i<0?dates.length:i;};
    return options.slice().sort((a,b)=>rank(a)-rank(b));
  }
  function promotedChoice(rows,dates) {
    const choices=rows.filter(o=>dates.includes(o.checkin+'/'+o.checkout) && Date.parse(o.checkin+'T00:00:00Z')+86400000>Date.now());
    return choices.find(o=>o.status==='available') || choices.find(o=>o.status!=='unavailable');
  }

  function initialFixedStay(rows, query) {
    const params = new URLSearchParams(query);
    if (!params.has('checkin') && !params.has('checkout')) return rows.find(row=>row.status==='available') || rows.find(row=>row.status!=='unavailable');
    const a=params.get('checkin'), b=params.get('checkout');
    if (params.getAll('checkin').length!==1 || params.getAll('checkout').length!==1 || !validStayDay(a) || !validStayDay(b) || b<=a) return null;
    return rows.find(row=>row.checkin===a && row.checkout===b && row.status!=='unavailable');
  }

  function validStayDay(value) {return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value+'T00:00:00Z')) && new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;}
  function validStayPolicy(p,id,fixed=false) {if(p?.mode==='fixed-options')return p.deal_id===id&&Array.isArray(p.options)&&p.options.length>0&&p.options.length<=12&&p.options.every(o=>validStayDay(o.checkin)&&validStayDay(o.checkout)&&o.checkin>=p.start&&o.checkout>o.checkin)&&validStayPolicy({...p,mode:'free-calendar'},id,true);if(p?.mode==='free-calendar')return p.enabled===true&&p.deal_id===id&&(fixed||[33,36,41,52].includes(id))&&p.can_book===true&&validStayDay(p.start)&&p.end===null&&p.min_nights===1&&p.max_nights===null&&Number.isInteger(p.guests)&&p.guests>=1&&p.guests<=6&&typeof p.expected_terms==='string';return !!p && p.enabled===true && p.deal_id===id && p.can_book===false && validStayDay(p.start) && validStayDay(p.end) && p.start<p.end && Number.isInteger(p.min_nights) && Number.isInteger(p.max_nights) && p.min_nights>=1 && p.max_nights>=p.min_nights && p.max_nights<=30 && Number.isInteger(p.guests) && p.guests>=1 && p.guests<=6;}
  function validStayDates(p,a,b) {const nights=(Date.parse(b)-Date.parse(a))/86400000;return validStayDay(a)&&validStayDay(b)&&a>=p.start&&b<=p.end&&nights>=p.min_nights&&nights<=p.max_nights;}
  function validStayResult(r,id,a,b,guests,now=Date.now()) {
    return !!r && r.deal_id===id && r.checkin===a && r.checkout===b && r.guests===guests && r.nights===(Date.parse(b)-Date.parse(a))/86400000 && r.currency==='EUR' && (r.can_book===false||([33,36,41,52].includes(id)||stayCapability?.mode==='fixed-options'&&stayCapability.deal_id===id)&&r.can_book===true) && Number.isFinite(r.checked_at) && Number.isFinite(r.valid_until) && r.checked_at<=now+5000 && r.valid_until>now && r.valid_until>r.checked_at && r.valid_until-r.checked_at<=60000 && Array.isArray(r.options) && r.options.length<=6 && ['available','unavailable','unknown','price_review_required'].includes(r.status) && (r.status==='available'?r.options.length>0:r.options.length===0) && r.options.every(o=>o && typeof o.room==='string' && typeof o.board==='string' && typeof o.cancellation==='string' && Number.isFinite(o.price)&&o.price>0);
  }

  // BEGIN DISPLAYED CHECKOUT TERMS
function checkoutCanonical(value) {
  return JSON.stringify(value, (_key, item) => item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
}

// This is a comparison with the displayed offer, never a client-selected price.
// Both sides normalize missing optional fields to null. No supplier costs are public.
function checkoutDisplayedTerms(deal) {
  const fields = ['id', 'title', 'price', 'deal_price', 'room_type', 'max_guests',
    'minimum_nights', 'travel_period_start', 'travel_period_end', 'cancellation_policy',
    'short_description', 'long_description', 'includes_breakfast', 'includes_wifi',
    'includes_parking', 'includes_late_checkout', 'includes_welcome_drink'];
  return checkoutCanonical(Object.fromEntries(fields.map(key => [key, deal?.[key] ?? null])));
}

  // END DISPLAYED CHECKOUT TERMS

  function supplierStorageKey(id) { return `sd-direct-checkout-v1:${id}`; }

  // Keep the old key on every uncertain response. Only the server can authorize a
  // deterministic successor after Stripe has confirmed the old session expired.
  async function recoverSupplierCheckout(request, hotelNotesAck) {
    let retries = 0, restarts = 0, quoteRetries = 0;
    for (;;) {
      let response, data;
      try {
        response = await fetch(CONFIG.supplierCheckoutEndpoint, {method:'POST',mode:'cors',credentials:'omit',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({...request,...(hotelNotesAck ? {hotel_notes_ack:hotelNotesAck} : {})})});
        data = await response.clone().json();
      } catch (_) {
        if (retries++ < 2) { await checkoutRecoveryDelay(); continue; }
        throw checkoutCustomerError('De controle van je betaalpoging duurt langer. Klik opnieuw op boeken om dezelfde poging veilig te hervatten.');
      }
      // Both quote rejections precede order admission and Stripe session creation.
      const quoteRejected = (mottoDecember || stayCapability?.mode === 'fixed-options') && response.status === 400 &&
        ['Approved production quote required', 'No approved, margin-safe production offer is available'].includes(data?.message);
      if (quoteRejected) {
        if (request.rate_ref) { delete request.rate_ref; quoteRetries++; continue; }
        if (quoteRetries < 2) {
          quoteRetries++;
          showBookingMessage('Het hotel bevestigt de kamer opnieuw. Even geduld…', 'info');
          await new Promise(resolve => setTimeout(resolve, 1500 * quoteRetries));
          continue;
        }
        const error = checkoutCustomerError('Het hotel heeft dit verblijf nog niet bevestigd. Controleer de beschikbaarheid opnieuw of kies een ander weekend.', 'changed');
        error.quoteUnconfirmed = true;
        throw error;
      }
      if ((!response.ok && (response.status >= 500 || response.status === 429)) || (response.ok && data?.status === 'checkout_check_pending')) {
        if (retries++ < 2) { await checkoutRecoveryDelay(); continue; }
        throw checkoutCustomerError('Je eerdere betaalpoging wordt nog gecontroleerd. Klik opnieuw op boeken om deze te hervatten.','pending');
      }
      if (response.ok && data?.status === 'checkout_paid') throw checkoutCustomerError('Deze betaalpoging is al betaald. Controleer je boekingsbevestiging; je hoeft niet opnieuw te betalen.','pending');
      if (response.ok && data?.status === 'checkout_processing') throw checkoutCustomerError('Je betaling wordt verwerkt. Wacht op de bevestiging; je hoeft niet opnieuw te betalen.','pending');
      if (!(response.ok && data?.status === 'checkout_restart')) return response;
      if (data.environment !== 'production' || data.checkout_created !== false || data.previous_session_closed !== true || !/^[a-f0-9]{64}$/.test(data.request_key || '') || data.request_key === request.request_key || restarts++ >= 2) throw checkoutCustomerError('Je betaalpoging wordt vernieuwd. Klik opnieuw op boeken om verder te gaan.');
      const key = supplierStorageKey(request.deal_id);
      let saved;
      try {
        saved = JSON.parse(sessionStorage.getItem(key) || 'null');
        if (saved?.request_key !== request.request_key) throw new Error('Concurrent checkout');
        sessionStorage.setItem(key, JSON.stringify({request_key:data.request_key,created_at:Date.now(),fingerprint:JSON.stringify({deal_id:request.deal_id,checkin:request.checkin,checkout:request.checkout,guest_count:request.guest_count})}));
      } catch (_) { throw checkoutCustomerError('Je betaalpoging kon niet worden hervat. Klik opnieuw op boeken.'); }
      request.request_key = data.request_key;
      hotelNotesAck = null;
      showBookingMessage('Je betaalpagina wordt voorbereid…', 'info');
    }
  }

  function checkoutRecoveryDelay() {
    showBookingMessage('Je betaalpagina wordt voorbereid…', 'info');
    return new Promise(resolve => setTimeout(resolve, 1200));
  }

  function supplierRequest(id, checkin, checkout, guests) {
    const dealId = Number(id);
    if (!Number.isSafeInteger(dealId) || dealId <= 0 || !Number.isInteger(guests) || guests < 1 || guests > 6) throw checkoutCustomerError("Deze hoteldeal ondersteunt dit aantal gasten niet.");
    const request = { deal_id: dealId, checkin, checkout, guest_count: guests, expected_terms: ['free-calendar','fixed-options'].includes(stayCapability?.mode)?stayCapability.expected_terms:checkoutDisplayedTerms(deal) };
    // Reuse the same key after reloading changed terms. The server checks those
    // terms against an existing intent; it can never replace a previously created order.
    const fingerprint = JSON.stringify({deal_id: dealId, checkin, checkout, guest_count: guests}), key = supplierStorageKey(id);
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(key) || "null"); }
    catch (_) { throw checkoutCustomerError("Je betaalpoging kan niet veilig worden bewaard. Neem contact op met SeasonDeals."); }
    if (saved) {
      if (!/^[a-f0-9]{64}$/.test(saved.request_key || "") || !Number.isFinite(saved.created_at)) throw checkoutCustomerError("Je eerdere betaalpoging kan niet worden herkend. Neem contact op met SeasonDeals.");
      // Age and changed stay details are reconciled by the server, never by
      // forgetting an existing key and potentially opening a second payment.
    } else {
      const bytes = new Uint8Array(32);
      window.crypto.getRandomValues(bytes);
      saved = { request_key: Array.from(bytes, b => b.toString(16).padStart(2, "0")).join(""), fingerprint, created_at: Date.now() };
      try { sessionStorage.setItem(key, JSON.stringify(saved)); }
      catch (_) { throw checkoutCustomerError("Je betaalpoging kan niet veilig worden bewaard. Neem contact op met SeasonDeals."); }
    }
    return { ...request, request_key: saved.request_key };
  }

  function validSupplierCheckout(data, url) {
    if (data?.environment !== "production" || data?.status !== "pending_payment" || data?.currency !== "EUR" || typeof url !== "string") return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" && parsed.hostname === "checkout.stripe.com" && !parsed.username && !parsed.password && !parsed.port && /^\/[a-z]\/pay\/cs_live_[A-Za-z0-9_]+$/.test(parsed.pathname);
    } catch (_) { return false; }
  }

  function setDateLimits(start, end) {
    const checkin = document.getElementById("sd-checkin"), checkout = document.getElementById("sd-checkout");
    if (!checkin || !checkout) return;
    if (deal.source === 'provider_sync' && !deal.stay_policy?.enabled && start && end) {
      checkin.value = start.toISOString().slice(0, 10);
      checkout.value = end.toISOString().slice(0, 10);
      checkin.disabled = true; checkout.disabled = true;
      const guests = document.getElementById('sd-guests');
      if (guests) { guests.value = String(deal.max_guests); guests.disabled = true; }
      return;
    }
    const today = new Date(); today.setHours(0,0,0,0);
    const min = start && start > today ? start : today;
    const minValue = inputDate(min); checkin.min = minValue; checkout.min = minValue;
    if (end) { const maxValue = inputDate(end); checkin.max = maxValue; checkout.max = maxValue; }
    checkin.addEventListener("change", () => { checkout.min = checkin.value || minValue; if (checkout.value && checkout.value <= checkin.value) checkout.value = ""; });
  }

  function openPhoto(index) { if (!gallery.length) return; activePhoto = index; updateLightbox(); document.getElementById("deal-lightbox")?.classList.add("is-open"); document.body.style.overflow = "hidden"; }
  function closePhoto() { document.getElementById("deal-lightbox")?.classList.remove("is-open"); document.body.style.overflow = ""; }
  function movePhoto(step) { activePhoto = (activePhoto + step + gallery.length) % gallery.length; updateLightbox(); }
  function updateLightbox() { const image=document.getElementById("lightbox-image"),counter=document.getElementById("lightbox-counter"); if(image) image.src=gallery[activePhoto]; if(counter) counter.textContent=`${activePhoto+1} / ${gallery.length}`; }
  function handleKeyboard(event) { if (!document.getElementById("deal-lightbox")?.classList.contains("is-open")) return; if(event.key==="Escape") closePhoto(); if(event.key==="ArrowRight") movePhoto(1); if(event.key==="ArrowLeft") movePhoto(-1); }
  async function shareDeal() { try { if(navigator.share) await navigator.share({title:deal.title,text:"Bekijk deze deal bij SeasonDeals",url:location.href}); else { await navigator.clipboard.writeText(location.href); showToast("De link naar deze deal is gekopieerd."); } } catch(error) { if(error?.name!=="AbortError") showToast("Kopieer de link uit je adresbalk om deze deal te delen."); } }

  function resolveDeals(data) { return [data,data?.items,data?.deals,data?.records,data?.data,data?.data?.items,data?.result,data?.result?.items].find(Array.isArray)||[]; }
  function isPublicDeal(item) { const status=String(item?.status||"").toLowerCase(); return (status==="active"||item?.is_active===true)&&(item?.deleted_at===0||item?.deleted_at===null||item?.deleted_at===undefined); }
  function getImages(item) { const values=[...(Array.isArray(item.external_image_urls)?item.external_image_urls:[]),...(Array.isArray(item.images)?item.images:[]),item.image,item.cover_image,item.image_url]; return [...new Set(values.map((value)=>typeof value==="string"?value:value?.url).filter(Boolean))]; }
  function getAmenities(item) {
    if (item.source === "provider_sync") return item.content_verified === true && Array.isArray(item.included_items) ? item.included_items.map(row => [true,row.icon,row.label,row.detail]) : [];
    return [[item.includes_breakfast === true,"☕","Ontbijt inbegrepen","Bij deze aanbieding"],[item.includes_wifi === true,"⌁","Wifi inbegrepen","Bij deze aanbieding"],[item.includes_parking === true,"P","Parkeren inbegrepen","Bij deze aanbieding"],[item.includes_late_checkout === true,"◷","Late check-out","Volgens de dealvoorwaarden"],[item.includes_welcome_drink === true,"◇","Welkomstdrankje","Bij deze aanbieding"]].filter(([active])=>active);
  }
  function renderAmenity([,icon,title,subtitle]) { return `<div class="amenity"><span class="amenity-icon">${icon}</span><div><strong>${escapeHtml(icon==='▱' ? roomText(title) : facilityText(title))}</strong><small>${escapeHtml(dealAmenityDetail(title,icon==='▱' ? mealText(subtitle) : subtitle))}</small></div></div>`; }
  function getRemaining(item) { if (item.source === "provider_sync") return null; const direct=number(item.remaining_inventory??item.available_quantity??item.inventory); return direct===null?null:Math.max(0,direct); }
  function getCategory(item) { const raw=[item.category_slug,item.category?.slug,item.category?.name,item.category,item.deal_type,item.package_type,item.type].filter(v=>typeof v==="string").join(" ").toLowerCase(); if(/wellness|spa|sauna/.test(raw))return"wellness";if(/massage|beauty|behandeling/.test(raw))return"massage";if(/ticket|event|concert|festival/.test(raw))return"tickets";if(/attract|uitje|park|museum|activiteit/.test(raw))return"attraction";return"hotel"; }
  function formatCategory(value){return({hotel:"Hotel",wellness:"Wellness",massage:"Massage",tickets:"Tickets",attraction:"Attractie"})[value]||"Deal";}
  function toDate(value){if(!value)return null;const raw=Number(value);const date=Number.isFinite(raw)?new Date(raw<1e11?raw*1000:raw):new Date(value);return Number.isNaN(date.getTime())?null:date;}
  function inputDate(date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;}
  function formatDate(date){return new Intl.DateTimeFormat(CONFIG.locale,{day:"numeric",month:"long",year:"numeric"}).format(date);}
  function formatCurrency(value){return new Intl.NumberFormat(CONFIG.locale,{style:"currency",currency:CONFIG.currency,maximumFractionDigits:2}).format(value||0);}
  function formatNumber(value){return new Intl.NumberFormat(CONFIG.locale,{maximumFractionDigits:0}).format(value||0);}
  function formatDecimal(value){return new Intl.NumberFormat(CONFIG.locale,{minimumFractionDigits:1,maximumFractionDigits:1}).format(value||0);}
  function number(value){const result=typeof value==="string"?Number(value.replace(",",".")):value;return Number.isFinite(result)?result:null;}
  function positiveNumber(...values){for(const value of values){const result=number(value);if(result!==null&&result>0)return result;}return 0;}
  function text(value,fallback){return value===null||value===undefined||String(value).trim()===""?fallback:String(value);}
  function formatText(value){return escapeHtml(value).replace(/\n/g,"<br>");}
  function displayCity(value) { const city = text(value, "").trim(); return /^the hague$/i.test(city) ? "Den Haag" : city; }
  function escapeHtml(value){return String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");}
  function escapeAttribute(value){return escapeHtml(value).replace(/`/g,"&#096;");}
  function checkoutCustomerError(message, bookingStage) {
    const error = new Error(message);
    error.customerMessage = message;
    error.bookingStage = bookingStage;
    return error;
  }

  function showBookingMessage(value,type){const el=document.getElementById("booking-message");if(!el)return;el.textContent=value;el.className=`booking-message is-visible is-${type}`;}
  function showToast(value){const toast=document.getElementById("preview-toast");if(!toast)return;toast.textContent=value;toast.classList.add("is-visible");clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove("is-visible"),3500);}
  function bindDealRetry() {
    document.getElementById("retry-deal")?.addEventListener("click",async function(){
      if(dealLoading||checkoutBusy)return;
      this.disabled=true;this.textContent="Aanbod controleren…";
      try { await loadDeal(); } finally { if(this.isConnected){this.disabled=false;this.textContent="Opnieuw controleren →";} }
    });
  }
  function showError(title,message,retry=false){container.innerHTML=`<section class="detail-error"><span>!</span><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>${retry ? '<button id="retry-deal" class="button button-primary" type="button">Opnieuw controleren →</button>' : ''}<a class="button button-primary" href="${escapeAttribute(CONFIG.homePage)}#deals">Terug naar alle deals <span>→</span></a></section>`;if(retry)bindDealRetry();}
})();
