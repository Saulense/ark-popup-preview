(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const day = 86400000;
  const iso = t => new Date(t).toISOString().slice(0,10);
  const first = '2026-12-01';
  const format = new Intl.NumberFormat('en-US');
  let fetchReport, period = '7', serial = 0;
  function clear() {
    for (const el of document.querySelectorAll('[data-offer-count]')) el.textContent='—';
    $('offerConversion').textContent='—';
    $('offerSales').textContent='—';
    $('offerRevenue').textContent='—';
    $('offerStamp').textContent='';
  }
  async function load() {
    if (!fetchReport || $('offer').hidden || document.body.classList.contains('locked')) return;
    const current=++serial;
    clear();
    const today=iso(Date.now());
    const end=period==='custom'?$('offerEnd').value:today;
    const start=period==='custom'?$('offerStart').value:period==='all'?first:
      [first,iso(Date.parse(today)-(Number(period)-1)*day)].sort()[1];
    const status=$('offerStatus');
    if (!start || !end || start<first || start>end || end>today){status.textContent='Choose a date range within the tracking period.';return;}
    status.textContent='Loading offer results…';
    try {
      const exclusiveEnd=iso(Date.parse(end)+day);
      const d=await fetchReport(start,exclusiveEnd);
      if(current!==serial || $('offer').hidden)return;
      const fields=['shown','accepted','declined','expired','orders','bottles','converted'];
      if(d.start!==start||d.end!==exclusiveEnd||!fields.every(k=>Number.isSafeInteger(d[k])&&d[k]>=0)||!Array.isArray(d.sales)||!Number.isFinite(Date.parse(d.as_of)))throw Error();
      const euro=d.revenue_eur;
      if(euro!==null && (typeof euro!=='string' || !/^\d+(?:\.\d+)?$/.test(euro) || !Number.isFinite(Number(euro))))throw Error();
      $('offerRevenue').textContent=euro===null?'Unavailable':new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(Number(euro));
      for(const el of document.querySelectorAll('[data-offer-count]'))el.textContent=format.format(d[el.dataset.offerCount]);
      $('offerConversion').textContent=d.shown?new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1}).format(d.converted/d.shown):'—';
      $('offerSales').textContent=d.sales.length?d.sales.map(x=>{
        if(!/^[A-Z]{3}$/.test(x.currency)||!Number.isFinite(Number(x.amount)))throw Error();
        return new Intl.NumberFormat('en-GB',{style:'currency',currency:x.currency,currencyDisplay:'code'}).format(Number(x.amount));
      }).join(' · '):'No paid add-on sales';
      status.textContent=start+' – '+end+' · UTC';
      $('offerStamp').textContent='Updated '+new Date(d.as_of).toLocaleString('en-GB',{timeZone:'UTC'})+' UTC';
    } catch {
      if(current===serial){clear();status.textContent='Offer results are unavailable. Refresh to try again.';}
    }
  }
  $('offerPeriods').onclick=e=>{
    const b=e.target.closest('[data-period]');if(!b)return;
    period=b.dataset.period;
    for(const x of $('offerPeriods').querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b));
    $('offerDates').hidden=period!=='custom';if(period!=='custom')load();
  };
  $('offerDates').onsubmit=e=>{e.preventDefault();load();};
  $('offerRefresh').onclick=load;
  $('offerStart').value=first;$('offerEnd').value=iso(Date.now());
  for(const id of ['offerStart','offerEnd']){$(id).min=first;$(id).max=iso(Date.now());}
  window.addEventListener('ark-workspace-view',load);
  window.ARKOfferView={connect(read){fetchReport=read;load();}};
})();
