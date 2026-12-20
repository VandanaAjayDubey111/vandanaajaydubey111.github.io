'use strict';
const dashRate=v=>v==null?'—':`${v.toFixed(1)}%`;
const dashDelta=(a,b)=>a==null||b==null||b===0?null:(a-b)/b*100;
const shortMoney=v=>v==null?'—':'₹'+new Intl.NumberFormat('en-IN',{notation:'compact',minimumFractionDigits:1,maximumFractionDigits:1}).format(v/100);
function sellerDate(value){
  if(!value)return 'Choose date';
  const d=new Date(value+'T12:00:00Z');if(Number.isNaN(d.getTime()))return 'Choose date';
  const day=d.getUTCDate(),suffix=day%100>=11&&day%100<=13?'th':({1:'st',2:'nd',3:'rd'}[day%10]||'th');
  return `${day}${suffix} ${d.toLocaleDateString('en-GB',{month:'long',timeZone:'UTC'})} ${d.getUTCFullYear()}`;
}
function chartDateRange(start,end=start){
 const part=value=>{const d=new Date(value+'T12:00:00Z');const day=d.getUTCDate(),suffix=day%100>=11&&day%100<=13?'th':({1:'st',2:'nd',3:'rd'}[day%10]||'th');return {day:`${day}${suffix}`,month:d.toLocaleDateString('en-GB',{month:'short',timeZone:'UTC'}),year:d.getUTCFullYear()};};
 const a=part(start),b=part(end);
 if(start===end)return `${a.day} ${a.month}`;
 if(a.year!==b.year)return `${a.day} ${a.month} ${a.year}–${b.day} ${b.month} ${b.year}`;
 return a.month===b.month?`${a.day}–${b.day} ${b.month}`:`${a.day} ${a.month}–${b.day} ${b.month}`;
}
function editProductComparison(){
 const form=$('#product-period-form');form.closest('details').open=true;form.scrollIntoView({behavior:'smooth',block:'center'});form.elements.baseline_start.focus({preventScroll:true});
}
function metricPeriod(start,end){
  if(!start||!end)return 'Dates unavailable';
  const days=Math.round((Date.parse(end)-Date.parse(start))/86400000)+1;
  return `${sellerDate(start)} - ${sellerDate(end)} · ${days} ${days===1?'day':'days'}`;
}
function friendlyDateInput(name,value){
  return `<span class="friendly-date"><span aria-hidden="true" class="date-face">${esc(sellerDate(value))}</span><span aria-hidden="true" class="date-icon">▦</span><input type="date" name="${name}" value="${esc(value)}" required></span>`;
}
function periodLengthNote(report){
 const c=report.current,b=report.baseline;if(!c||!b||!c.period_days||c.period_days===b.period_days)return '';
 return `<p class="comparison-help">${c.period_days} current days vs ${b.period_days} comparison days. Total changes include the difference in duration.</p><p class="daily-average">Average sales / day: <b>${money(c.daily_sales)}</b> vs <b>${money(b.daily_sales)}</b> ${metricMovement(c.daily_sales,b.daily_sales)}. Daily averages do not adjust for seasonality.</p>`;
}
function comparisonPeriod(report){
  return `<div class="metric-period-box"><div><b>Current period</b><span>${esc(metricPeriod(report.start,report.end))}</span></div><div><b>Comparison period</b><span>${esc(metricPeriod(report.baseline_start,report.baseline_end))}</span></div><small>Values cover the current period. Every change arrow compares it with the comparison period above.</small>${report.baseline?.complete===false?'<p class="comparison-help">Comparison-period sales coverage is incomplete. Choose dates within your imported reports; changing dates does not create missing data.</p>':''}<button type="button" data-edit-comparison>Change comparison period</button></div>`;
}
function applyEverywhere(period){
  state.start=period.start;state.end=period.end;
  state.globalPeriod={workspace:state.workspace,...period};
  state.productPeriod=null;state.historyPeriod=null;state.decisionPeriod=null;
}
function dateFields(r){
  return `<fieldset><legend>Current period</legend><label>Start date${friendlyDateInput('start',r.start)}</label><label>End date${friendlyDateInput('end',r.end)}</label></fieldset><fieldset><legend>Comparison period</legend><label>Start date${friendlyDateInput('baseline_start',r.baseline_start)}</label><label>End date${friendlyDateInput('baseline_end',r.baseline_end)}</label></fieldset><button type="button" data-month title="Uses the month containing your current end date. Partial months compare through the same day; full months compare in full.">Compare month to month</button>`;
}
function bindDateForm(id,onApply){
  const form=document.getElementById(id);
  const updateFaces=()=>form.querySelectorAll('.friendly-date input').forEach(input=>{input.parentElement.querySelector('.date-face').textContent=sellerDate(input.value);});
  form.querySelectorAll('.friendly-date input').forEach(input=>{input.oninput=updateFaces;input.onchange=updateFaces;input.onclick=()=>{try{input.showPicker?.();}catch(_){}};});
  form.querySelector('[data-month]').onclick=()=>{
    const value=form.elements.end.value;if(!value)return;
    const end=new Date(value+'T12:00:00Z');if(Number.isNaN(end.getTime()))return;
    const year=end.getUTCFullYear(),month=end.getUTCMonth(),day=end.getUTCDate();
    const currentLast=new Date(Date.UTC(year,month+1,0)).getUTCDate();
    const previousLast=new Date(Date.UTC(year,month,0)).getUTCDate();
    const iso=d=>d.toISOString().slice(0,10);
    form.elements.start.value=iso(new Date(Date.UTC(year,month,1)));
    form.elements.baseline_start.value=iso(new Date(Date.UTC(year,month-1,1)));
    form.elements.baseline_end.value=iso(new Date(Date.UTC(year,month-1,day===currentLast?previousLast:Math.min(day,previousLast))));
    updateFaces();form.requestSubmit();
  };
  form.onsubmit=async e=>{e.preventDefault();const values=Object.fromEntries(new FormData(form));try{
    await api('/api/overview?'+new URLSearchParams({workspace:state.workspace,...values}));
    await onApply(values);
  }catch(err){notice(err.message,true);}};
}
function historyBuckets(daily,grain){
  const groups=new Map();
  for(const row of daily){
    const day=new Date(row.date+'T12:00:00Z');
    if(grain==='weekly')day.setUTCDate(day.getUTCDate()-(day.getUTCDay()+6)%7);
    const key=grain==='monthly'?row.date.slice(0,7):grain==='weekly'?day.toISOString().slice(0,10):row.date;
    let bucket=groups.get(key);
    if(!bucket){bucket={date:row.date,end:row.date,sales:0,units:0,days:0,expected:grain==='weekly'?7:grain==='monthly'?new Date(day.getUTCFullYear(),day.getUTCMonth()+1,0).getDate():1};groups.set(key,bucket);}
    bucket.end=row.date;bucket.days++;bucket.partial=bucket.days<bucket.expected;
    for(const field of ['sales','units']){
      const value=row[field]??(row.complete&&row.row_count===0?0:null);
      bucket[field]=bucket[field]==null||value==null?null:bucket[field]+value;
    }
  }
  return [...groups.values()];
}
function latestCoveredPair(daily){
  for(let i=daily.length-1;i>=13;i--){
    const window=daily.slice(i-13,i+1);
    if(window.every((r,j)=>r.complete&&(j===0||(Date.parse(r.date)-Date.parse(window[j-1].date))===86400000)))return {start:window[7].date,end:window[13].date};
  }
  return null;
}
function trendGraphic(rows,key,selectedStart,selectedEnd){
  const valid=rows.filter(x=>x[key]!=null);if(!valid.length)return '<div class="chart-empty">Complete coverage needed for this date range</div>';
  const expanded=!state.historyFit;
  const width=expanded?Math.max(670,rows.length*(state.historyGrain==='daily'?Math.max(160,(state.historyZoom||48)*3):Math.max(175,(state.historyZoom||48)*3))+160):670;
  const max=Math.max(1,...valid.map(x=>x[key])),x=i=>90+i*(width-180)/Math.max(1,rows.length-1),y=v=>174-v/max*145;
  let path='',active=false;
  rows.forEach((r,i)=>{if(r[key]==null){active=false;return;}path+=`${active&&!r.partial?'L':'M'}${x(i)},${y(r[key])} `;active=!r.partial;});
  const fmt=key==='sales'?shortMoney:num;
  return `<svg viewBox="0 0 ${width} 236" width="${width}" height="236" class="dash-trend ${expanded?'expanded-trend':''}" role="img" aria-label="${esc(state.historyGrain||'weekly')} ${key==='sales'?'ordered sales in rupees':'ordered units'}; missing coverage appears as gaps"><text x="55" y="13">${key==='sales'?'Ordered sales (₹)':'Ordered units'}</text><text x="${width/2}" y="230" text-anchor="middle">Date · ${selectedStart?.slice(0,4)||''}${selectedEnd?.slice(0,4)!==selectedStart?.slice(0,4)?'–'+selectedEnd?.slice(0,4):''}</text>${[0,.5,1].map(t=>`<line x1="55" x2="${width-25}" y1="${y(t*max)}" y2="${y(t*max)}" stroke="#e8eceb"/><text x="46" y="${y(t*max)+4}" text-anchor="end">${esc(fmt(t*max))}</text>`).join('')}<path d="${path}" fill="none" stroke="#27664f" stroke-width="3" stroke-linejoin="round"/>${rows.map((r,i)=>r[key]==null?'':`<circle tabindex="0" data-point="${i}" aria-label="${esc(sellerDate(rows[i].date))}: ${esc(key==='sales'?money(rows[i][key]):num(rows[i][key]))}" cx="${x(i)}" cy="${y(r[key])}" r="4" fill="${r.partial?'#fff0cd':'#fff'}" stroke="${r.partial?'#a66a19':'#27664f'}" stroke-width="2"><title>${esc(sellerDate(r.date))} - ${esc(sellerDate(r.end))}: ${esc(key==='sales'?money(r[key]):num(r[key]))}</title></circle>`).join('')}${rows.map((r,i)=>expanded||i%Math.max(1,Math.ceil(rows.length/3))===0||i===rows.length-1?`<text x="${x(i)}" y="201" text-anchor="middle">${esc(chartDateRange(r.date,r.end))}${r.partial?' *':''}</text>`:'').join('')}</svg>`;
}
async function renderVisualOverview(){
  if(!state.workspace)return welcome();
  const workspace=state.workspace,token=++state.renderToken,q={...(state.globalPeriod?.workspace===state.workspace?state.globalPeriod:{}),workspace};if(state.start&&state.end){q.start=state.start;q.end=state.end;}
  let [r,d]=await Promise.all([api('/api/overview?'+new URLSearchParams(q)),api('/api/discovery?'+new URLSearchParams({workspace}))]);
  if(workspace!==state.workspace||token!==state.renderToken||state.view!=='overview')return;
  if(!q.start&&currentWorkspace()?.demo&&d.start&&d.end){
    r=await api('/api/overview?'+new URLSearchParams({workspace,start:d.start,end:d.end}));
    if(workspace!==state.workspace||token!==state.renderToken||state.view!=='overview')return;
  }
  state.report=r;state.discovery=d;
  if(r.empty){$('#page').innerHTML='<div class="empty"><h1>Your business, at a glance.</h1><p>Add your sales report to start.</p><button id="empty-upload" class="primary">Upload reports</button></div>';$('#empty-upload').onclick=()=>navigate('imports');return;}
  state.start=r.start;state.end=r.end;
  const spans=r.history.filter(h=>h.active&&h.complete&&h.kind===r.sales_kind);
  const dataStart=spans.length?spans.map(h=>h.start).sort()[0]:d.start;
  const dataEnd=spans.length?spans.map(h=>h.end).sort().at(-1):d.end;
  const datasetWorkspace=state.workspaces.find(w=>w.demo);
  const c=r.current,b=r.baseline,latest=r.retention;
  const card=(label,value,detail,cls='')=>`<article class="dash-kpi ${cls}"><span>${label}</span><strong>${esc(value)}</strong><small>${detail}</small></article>`;
  const change=(a,b,currency=false)=>`${metricMovement(a,b,false,false,currency)}${a!=null&&b!=null?' vs comparison period':''}`;
  state.historyGrain=state.historyGrain||'weekly';state.historyMetric=state.historyMetric||'sales';
  const rows=historyBuckets(r.daily,state.historyGrain);
  let historyReport=r;
  if(state.historyPeriod?.workspace===workspace){historyReport=await api('/api/overview?'+new URLSearchParams(state.historyPeriod));}
  const productReport=historyReport,movement=historyReport,localComparison=historyReport!==r;
  if(workspace!==state.workspace||token!==state.renderToken)return;
  const historyBaseline=await api('/api/overview?'+new URLSearchParams({workspace,start:historyReport.baseline_start,end:historyReport.baseline_end}));
  if(workspace!==state.workspace||token!==state.renderToken)return;
  const periodForm=`<form class="date-scope-form" id="period">${dateFields(r)}<button class="primary">Apply everywhere</button></form>`;
  $('#page').innerHTML=`<div class="dashboard"><div class="dash-header"><div><div class="eyebrow">BUSINESS OVERVIEW</div><h1>See the change. Find the cause.</h1></div></div><div class="dash-context"><span>${esc(metricPeriod(r.start,r.end))}</span><button id="dash-coverage" class="text-button">${c.complete?(b.complete?'● Sales & comparison covered':'● Selected sales covered · comparison period data missing'):'○ Selected sales coverage incomplete'} · Reports ↗</button></div>
  <div class="dataset-context"><span><strong>${esc(currentWorkspace()?.name)}</strong> · ${r.products.length} products · Sales reports: ${esc(sellerDate(dataStart))} - ${esc(sellerDate(dataEnd))}</span><button id="use-data-dates">Use dataset dates</button>${!currentWorkspace()?.demo&&datasetWorkspace?'<button id="use-assignment-data">Open assignment dataset ↗</button>':''}</div>
  ${!c.complete?'<div class="coverage-explanation" role="status">Selected dates do not have complete sales coverage. Totals are withheld rather than treating missing dates as zero. Choose “Use dataset dates” or import the missing reports.</div>':!b.complete?'<div class="coverage-explanation">Selected-period totals are available. The comparison period has incomplete coverage. Headline changes are unavailable. Choose product comparison dates below for a covered comparison.</div>':''}
  ${outcomeNorthStar(d.nsm)}<section class="shared-kpi-filter"><div><strong>Dashboard dates · apply everywhere</strong><small>Updates all five metrics, charts, product review and decision review dates. Clears local overrides. Retained units use deliveries in this range; 30-day return maturity still applies.</small></div>${periodForm}<div class="quick-dates"><button data-range="7">Latest 7 days</button><button data-range="30">Latest 30 days</button><button data-range="all">All data</button></div><small>${esc(metricPeriod(r.start,r.end))} · Changes vs ${esc(metricPeriod(r.baseline_start,r.baseline_end))}</small></section>${periodLengthNote(r)}<div class="dash-kpis">${card('Retained units · selected dates',latest?.status==='mature'?num(latest.retained_units):latest?.status==='provisional'?'Provisional':'Unavailable',latest?`${latest.status==='mature'?'Mature · full return window observed':latest.status==='provisional'?'Provisional · full return window pending':'Delivery evidence unavailable'}`:'Delivery & return data needed','north-star',latest?metricPeriod(latest.start,latest.end):'Delivery dates unavailable')}${card('Ordered sales',money(c.sales),change(c.sales,b.sales))}${card('Contribution',money(c.profit),change(c.profit,b.profit,true))}${card('Ordered units',num(c.units),change(c.units,b.units))}${card('Average order value',money(c.aov),`${num(c.orders)} placed orders · ${change(c.aov,b.aov)}`)}</div>
  <div class="dash-charts"><section class="dash-panel"><div class="dash-panel-head"><div><h2>Account sales history</h2><small>${historyReport===r?'Following dashboard dates':'Custom chart dates'} · ${esc(metricPeriod(historyReport.start,historyReport.end))}</small></div><div class="segmented" aria-label="Trend metric"><button data-trend="sales" class="selected" aria-pressed="true">Sales</button><button data-trend="units" aria-pressed="false">Units</button></div></div><div class="history-controls"><details class="local-dates" open><summary>Chart dates & comparison period</summary><form id="history-period-form" class="date-scope-form">${dateFields(historyReport)}<button class="primary">Apply to chart & products</button><button type="button" id="history-follow">Follow dashboard dates</button></form></details><label>Group by<select id="history-grain" aria-label="Group history by"><option value="daily">Day</option><option value="weekly">Week</option><option value="monthly">Month</option></select></label></div><div class="history-zoom"><button id="zoom-out" aria-label="Decrease chart zoom">−</button><button id="zoom-in" aria-label="Increase chart zoom">＋</button><button id="zoom-fit">Fit all</button><button id="zoom-days">Individual days</button><span>Scroll horizontally for more dates · select a point for its value</span></div><div id="dash-chart" tabindex="0" aria-label="Sales history chart, scroll horizontally to explore dates">${trendGraphic(rows,state.historyMetric,r.start,r.end)}</div><div id="history-value" class="history-value" role="status">Select a point to inspect its date and amount.</div><details class="history-comparison"><summary>Comparison history · ${esc(metricPeriod(historyReport.baseline_start,historyReport.baseline_end))}</summary><p>Separate calendar periods, same grouping. Read each axis by its actual dates.</p><div id="comparison-chart" class="comparison-chart"></div></details><div class="dash-legend"><span><i></i> <span id="history-legend">${esc(state.historyGrain)} totals</span></span><span>* Partial period · amber point; excluded from the full-period line</span></div></section>
  <section class="dash-panel metric-explorer" id="metric-explorer"></section></div>
<div class="dash-bottom"><section class="dash-panel products-panel"><div class="dash-panel-head"><div><h2>Product performance <span class="count">${r.products.length}</span></h2><small>Following Account sales history dates · select a product to investigate</small></div><select id="product-sort" aria-label="Sort products"><option value="drop">Largest decline</option><option value="gain">Largest growth</option><option value="sales">Highest sales</option></select></div><div class="dash-table-scroll"><table class="dash-table"><thead><tr><th>Product / variant</th><th>Sales<small>Current period</small></th><th>What to watch</th><th>Units<small>Current period</small></th><th>Contribution<small>Current period</small></th></tr></thead><tbody id="dash-products"></tbody></table></div><div class="dash-table-footer">${productReport.current.complete&&productReport.baseline.complete?`${productReport.products.filter(p=>p.delta<0).length} declining · ${productReport.products.filter(p=>p.delta>0).length} growing <span>Arrows show direction; colour shows favourable/adverse movement</span>`:'Comparison period has incomplete sales coverage — no change is inferred'}</div></section><section class="dash-panel driver-panel" id="dash-drivers" aria-live="polite"></section></div>
  <div class="dash-footer"><button id="dash-alerts" class="text-button">${d.alerts.length} flagged product-weeks · review evidence ↗</button></div>
  <details class="dash-notes"><summary>Metric definitions, monthly NSM & data limits</summary><p>Ordered sales include later cancellations; exclude tax and shipping. Contribution excludes overhead, tax and financing. AOV uses distinct placed orders. Retained units count deliveries in the selected range less their physical returns within 30 days. Selecting a full calendar month measures the monthly NSM; other ranges are period diagnostics. Chart labels abbreviate INR; full amounts appear on hover. All displayed monetary amounts use rupees.</p>${d.nsm.map(n=>retentionCard(n,n.month)).join('')}<p>${currentWorkspace()?.demo?'Synthetic final-knowledge demo; not a historical replay or real seller results.':'Coverage is based on supplied reports and declarations.'} Missing evidence is not zero. Before/after movements do not establish causality.</p></details>${currentWorkspace()?.demo?`<section class="scenario-shortcuts case-preview"><div><div class="eyebrow">NEXT · PAGE 3 · DECISIONS & OUTCOMES</div><h2>Three sales dips. Three different investigations.</h2><p>These cases test three links in the path to our NSM: getting discovered, winning an order and fulfilling demand. Open a case to see the evidence and whether retained deliveries recover.</p></div><div class="case-preview-grid"><article><h3>1 · Storage containers</h3><b>Visibility & competition</b><p>Visits fall alongside weaker search rank and Buy Box share. Compare the timing and competitor quotes to understand where demand was lost.</p><p><b>Why it matters:</b> fewer visits and offer wins can mean fewer products delivered and kept.</p><button data-case="SIM-SKU-01">View storage containers RCA →</button></article><article><h3>2 · Lunch boxes</h3><b>Conversion</b><p>Visits stay stable, but fewer product views lead to orders. Check conversion against price, Buy Box and availability evidence.</p><p><b>Why it matters:</b> more traffic will not fix a purchase problem; existing visits need to become retained deliveries.</p><button data-case="SIM-SKU-05">View lunch boxes RCA →</button></article><article><h3>3 · Pantry organisers</h3><b>Availability</b><p>Stock remains at the end of the day, yet the offer has unavailable hours. Inspect interruptions that closing inventory hides.</p><p><b>Why it matters:</b> stock must be purchasable to turn demand into fulfilled, kept units.</p><button data-case="SIM-SKU-07">View pantry organisers RCA →</button></article></div><small>Case evidence: 27th July 2026 - 2nd August 2026 vs 20th July 2026 - 26th July 2026. Observed follow-up: 3rd - 9th August 2026. These fixed simulated case dates are separate from your chart filters; monthly NSM results are labelled in each case. Signals suggest explanations, not proven causal effects.</small></section>`:''}</div>`;
  bindDateForm('period',async values=>{applyEverywhere(values);await navigate('overview');});
  document.querySelectorAll('[data-range]').forEach(button=>button.onclick=()=>{const date=new Date(dataEnd+'T12:00:00Z');date.setUTCDate(date.getUTCDate()-Number(button.dataset.range)+1);applyEverywhere({start:button.dataset.range==='all'?dataStart:date.toISOString().slice(0,10),end:dataEnd});navigate('overview');});
  bindDateForm('history-period-form',async values=>{state.historyPeriod={workspace,...values};await navigate('overview');});
  $('#history-follow').onclick=()=>{state.historyPeriod=null;navigate('overview');};
  document.querySelectorAll('[data-case]').forEach(button=>button.onclick=()=>openSimulatedCase(button));
  $('#dash-coverage').onclick=()=>navigate('imports');
  $('#use-data-dates').onclick=()=>{applyEverywhere({start:dataStart,end:dataEnd});navigate('overview');};
  $('#use-assignment-data')?.addEventListener('click',async()=>{state.start='';state.end='';await refreshWorkspaces(datasetWorkspace.id);await navigate('overview');});
  const redrawHistory=()=>{
    $('#dash-chart').innerHTML=trendGraphic(historyBuckets(historyReport.daily,state.historyGrain),state.historyMetric,historyReport.start,historyReport.end);
    $('#comparison-chart').innerHTML=trendGraphic(historyBuckets(historyBaseline.daily||[],state.historyGrain),state.historyMetric,historyBaseline.start,historyBaseline.end).replaceAll('data-point=', 'data-baseline-point=');
    $('#history-value').textContent=`${historyReport.daily.filter(x=>x[state.historyMetric]!=null).length} of ${historyReport.daily.length} selected days have ${state.historyMetric} data. Select a point for its value.`;
    document.querySelectorAll('[data-baseline-point]').forEach(point=>{const show=()=>{const item=historyBuckets(historyBaseline.daily||[],state.historyGrain)[+point.dataset.baselinePoint];$('#history-value').textContent=`Comparison: ${sellerDate(item.date)} - ${sellerDate(item.end)} · Sales ${money(item.sales)} · Units ${num(item.units)}${item.partial?' · Partial period':''}`;};point.onclick=show;point.onfocus=show;});
    document.querySelectorAll('[data-point]').forEach(point=>{const show=()=>{const item=historyBuckets(historyReport.daily,state.historyGrain)[+point.dataset.point];$('#history-value').textContent=`${sellerDate(item.date)}${item.end!==item.date?' - '+sellerDate(item.end):''} ${item.partial?' · Partial period: '+item.days+' of '+item.expected+' days':''} · Sales ${money(item.sales)} · Units ${num(item.units)}`;};point.onclick=show;point.onfocus=show;point.onmouseenter=show;});
    document.querySelectorAll('.history-zoom button').forEach(b=>b.disabled=false);
    $('#history-legend').textContent=`${state.historyGrain} ${state.historyMetric==='sales'?'sales':'unit'} totals`;
    document.querySelectorAll('[data-trend]').forEach(x=>{x.classList.toggle('selected',x.dataset.trend===state.historyMetric);x.setAttribute('aria-pressed',String(x.dataset.trend===state.historyMetric));});
  };
  $('#history-grain').value=state.historyGrain;
  $('#history-grain').onchange=e=>{state.historyGrain=e.target.value;redrawHistory();};
  document.querySelectorAll('[data-trend]').forEach(button=>button.onclick=()=>{state.historyMetric=button.dataset.trend;redrawHistory();});
  $('#zoom-in').onclick=()=>{state.historyFit=false;state.historyZoom=Math.min(120,(state.historyZoom||48)+16);redrawHistory();};
  $('#zoom-out').onclick=()=>{state.historyFit=false;state.historyZoom=Math.max(32,(state.historyZoom||48)-16);redrawHistory();};
  $('#zoom-fit').onclick=()=>{state.historyFit=true;redrawHistory();};
  $('#zoom-days').onclick=()=>{state.historyGrain='daily';$('#history-grain').value='daily';state.historyFit=false;redrawHistory();};
  redrawHistory();
  $('#align-product-period')?.addEventListener('click',()=>{state.start=productReport.start;state.end=productReport.end;navigate('overview');});
  $('#apply-movement-period')?.addEventListener('click',()=>{applyEverywhere({start:movement.start,end:movement.end,baseline_start:movement.baseline_start,baseline_end:movement.baseline_end});navigate('overview');});
  let selected=productReport.products.some(p=>p.sku===state.selectedSku)?state.selectedSku:[...productReport.products].sort((a,b)=>(a.delta??Infinity)-(b.delta??Infinity))[0]?.sku;
  const select=sku=>{selected=sku;state.selectedSku=sku;renderDashboardDrivers(productReport.products.find(p=>p.sku===sku),productReport);document.querySelectorAll('[data-product-row]').forEach(tr=>tr.classList.toggle('selected',tr.dataset.productRow===sku));};
  const renderTable=()=>{const products=[...productReport.products],sort=$('#product-sort').value;products.sort((a,b)=>sort==='sales'?(b.current.sales??-Infinity)-(a.current.sales??-Infinity):sort==='gain'?(b.delta??-Infinity)-(a.delta??-Infinity):(a.delta??Infinity)-(b.delta??Infinity));$('#dash-products').innerHTML=products.map(p=>`<tr data-product-row="${esc(p.sku)}" class="${selected===p.sku?'selected':''}"><td><button data-select-sku="${esc(p.sku)}" class="product-select">${esc(p.title)}<small>${esc(p.sku)}</small></button></td><td>${money(p.current.sales)}<small>${metricMovement(p.current.sales,p.baseline.sales)}</small></td><td><span class="product-signal">${esc(productSignal(p))}</span></td><td>${num(p.current.units??(p.current.complete&&p.current.row_count===0?0:null))}<small>${metricMovement(p.current.units,p.baseline.units)}</small></td><td>${money(p.current.profit)}<small>${metricMovement(p.current.profit,p.baseline.profit,false,false,true)}</small></td></tr>`).join('');document.querySelectorAll('[data-select-sku]').forEach(button=>button.onclick=()=>select(button.dataset.selectSku));};
  if(!productReport.baseline.complete)$('#product-sort').value='sales';
  $('#product-sort').onchange=renderTable;renderTable();if(selected)select(selected);
  renderMetricExplorer(productReport,localComparison,sku=>{select(sku);$('#dash-drivers').scrollIntoView({behavior:'smooth',block:'center'});});
  $('#dash-alerts').onclick=()=>{modal(`<div class="modal-content">${modalHeader('Flagged product-weeks','90-day scan · compared with prior four complete weeks')}<p class="small muted">${esc(d.note)}</p><div class="table-wrap"><table><thead><tr><th>Product</th><th>Week</th><th>Sales difference</th><th></th></tr></thead><tbody>${d.alerts.map((a,i)=>`<tr><td>${esc(a.title)}</td><td>${esc(sellerDate(a.start))}</td><td>${money(a.sales_difference)}</td><td><button data-open-alert="${i}">Investigate</button></td></tr>`).join('')}</tbody></table></div></div>`);document.querySelectorAll('[data-open-alert]').forEach(button=>button.onclick=async()=>{const a=d.alerts[+button.dataset.openAlert];$('#modal').close();applyEverywhere({start:a.start,end:a.end});await renderOverview();await investigate(a.sku);});};
}
function metricMovement(current,previous,lowerBetter=false,points=false,currency=false){
  if(current==null)return '<span class="movement muted">Current period data missing</span>';
  if(previous==null)return '<span class="movement muted">Comparison period data missing</span>';
  const delta=current-previous;
  if(delta===0)return '<span class="movement muted">→ Unchanged</span>';
  const favourable=lowerBetter?delta<0:delta>0;
  const value=points?`${Math.abs(delta).toFixed(1)} pp`:currency?money(Math.abs(delta)):previous>0?`${Math.abs(delta/previous*100).toFixed(1)}%`:`${num(Math.abs(delta))} (from ${num(previous)})`;
  return `<span class="movement ${favourable?'positive':'negative'}" aria-label="${delta>0?'Increased':'Decreased'} ${esc(value)}; ${favourable?'favourable':'adverse'} movement">${delta>0?'↑':'↓'} ${esc(value)}</span>`;
}
function productSignal(p){
  const c=p.current,b=p.baseline;
  if(c.profit!=null&&c.profit<0)return 'Losing contribution';
  if(p.delta>0&&c.profit!=null&&b.profit!=null&&c.profit<b.profit)return 'Sales up, contribution down';
  if(p.delta<0&&c.profit!=null&&b.profit!=null&&c.profit>b.profit)return 'Sales down, contribution up';
  if(c.stockout_hours>0)return 'Availability interruption observed';
  if(c.search_rank!=null&&b.search_rank!=null&&c.search_rank-b.search_rank>=3&&c.sessions<b.sessions)return 'Search rank and visits deteriorated';
  if(c.view_order_pct!=null&&b.view_order_pct!=null&&c.view_order_pct<b.view_order_pct*.8&&c.sessions>=b.sessions*.95)return 'Views are converting less often';
  if(c.cancelled_pct!=null&&b.cancelled_pct!=null&&c.cancelled_pct-b.cancelled_pct>=2)return 'Cancellations rising';
  if(c.buy_box_pct!=null&&b.buy_box_pct!=null&&b.buy_box_pct-c.buy_box_pct>=5)return 'Buy Box share falling';
  if(c.sessions!=null&&b.sessions>0&&(c.sessions-b.sessions)/b.sessions<=-.05)return 'Traffic falling';
  if(p.delta==null)return 'Review comparison period';
  return p.delta<0?'Sales falling':p.delta>0?'Sales growing':'Sales unchanged';
}
function renderDashboardDrivers(p,report=state.report){
  if(!p)return;const c=p.current,b=p.baseline;
  const drivers=[['Product visits','sessions',false,false,'Sessions indicate traffic reaching this product.'],['Units per 100 sessions','unit_session_pct',true,false,'Units, not unique customers; can exceed 100.'],['Buy Box share','buy_box_pct',true,false,'A lower share can reduce opportunities to win orders.'],['Cancelled-unit rate','cancelled_pct',true,true,'Lower is better; this is not Amazon’s seller-cancelled order metric.']];
  const supported=p.diagnosis?.hypotheses?.filter(h=>h.status==='supported')||[];
  const next=c.stockout_hours>0?'Check availability holds, reserved stock and receiving delays before ordering more inventory.':c.view_order_pct!=null&&b.view_order_pct!=null&&c.view_order_pct<b.view_order_pct*.8&&c.sessions>=b.sessions*.95?'Inspect listing changes, content and shopper expectations; traffic held while view-to-order conversion fell.':supported[0]?.next||(c.profit!=null&&c.profit<0?'Review fulfilment costs, refunds and ad spend before scaling.':p.delta==null?'Choose covered comparison dates before diagnosing a change.':'Check price, stock and traffic changes before deciding whether to intervene.');
  $('#dash-drivers').innerHTML=`<div class="dash-panel-head"><div><span class="eyebrow">UNDERSTAND THIS PRODUCT</span><h2>${esc(p.title)}</h2><small>${esc(p.sku)}</small></div></div><div class="product-takeaway"><strong>${esc(productSignal(p))}</strong><p>Sales ${metricMovement(c.sales,b.sales)} · contribution ${metricMovement(c.profit,b.profit,false,false,true)}</p></div>${productSalesSpark(p,report)}<div class="driver-legend"><span>Driver · why it matters</span><span>Current / change vs comparison</span></div>${drivers.map(([label,key,rate,lower,note])=>`<div class="explained-driver"><div><strong>${label}</strong><small>${note}</small></div><div><b>${rate?dashRate(c[key]):num(c[key])}</b>${metricMovement(c[key],b[key],lower,rate)}<small>Comparison value: ${rate?dashRate(b[key]):num(b[key])}</small></div></div>`).join('')}<div class="assignment-drivers"><h3>Search, competition & stock</h3><p>${esc(c.query_details?.[0]?.keyword||'Search observations unavailable')} · rank ${num(b.search_rank)} → ${num(c.search_rank)} (higher is worse)</p><details><summary>Search terms, clicks & visibility</summary><div class="table-wrap"><table><thead><tr><th>Query</th><th>Rank before → now</th><th>Impressions</th><th>Clicks</th><th>Coverage</th></tr></thead><tbody>${(c.query_details||[]).map(q=>`<tr><td>${esc(q.keyword)}</td><td>${num(b.query_details?.find(old=>old.keyword===q.keyword)?.rank)} → ${num(q.rank)}</td><td>${num(q.impressions)}</td><td>${num(q.clicks)}</td><td>${q.days} days · ${q.complete?'complete':'partial'}</td></tr>`).join('')}</tbody></table></div><small>Ranks are median observed positions; query counts in the demo are constructed simulation, not independent causal evidence.</small></details><p>Competing offer: ${money(b.competitor_price)} → ${money(c.competitor_price)} · ${esc(c.competitor_relation||'coverage unavailable')}</p><p>Available: ${num(c.available)} units · ${num(c.stockout_hours)} stockout hours · ${dashRate(c.sell_through_pct)} sell-through</p><p>View-to-order: ${dashRate(b.view_order_pct)} → ${dashRate(c.view_order_pct)} · Mature returns: ${dashRate(c.return_rate_pct)}</p></div><div class="next-check"><strong>Next check</strong><p>${esc(next)}</p><small>Signals support an investigation, not a proven cause. Verify retained deliveries after the return window before declaring success.</small></div><details class="benchmark-notes"><summary>What is the benchmark?</summary><p><b>Primary comparison:</b> this SKU in your selected comparison period (${esc(sellerDate(report.baseline_start))} - ${esc(sellerDate(report.baseline_end))}). Contiguous seven-day comparisons include the same weekdays; custom periods may differ.</p><p><b>Review rules:</b> traffic down 5%, Buy Box down 5 percentage points, cancelled units up 2 points. These are prototype investigation rules, not market standards or statistical significance.</p><p><b>Market/category benchmark:</b> not supplied. Product category, price, fulfilment and date window must match before a peer comparison is credible. Units per session is not customer conversion.</p><p><b>Amazon policy:</b> seller pre-fulfilment cancelled orders should stay under 2.5% over 7 days. Our all-cause cancelled-unit metric cannot be assessed against it. A matching report is required. <a href="https://sellercentral.amazon.in/seller-forums/discussions/t/7ff2b981-1e19-43c4-af51-a5c28a34a5b7" target="_blank" rel="noopener">Amazon definition ↗</a></p><p>Amazon Ads offers eligible advertisers category-peer benchmarks, including medians. These are advertising benchmarks, not a universal SKU conversion target. No matching peer data is imported here. <a href="https://advertising.amazon.com/help/GXRC3X4EEPXH8NVE" target="_blank" rel="noopener">Amazon benchmark reporting ↗</a></p><p><b>Contribution:</b> positive is above variable-cost break-even, not proof of net profitability; overhead is excluded.</p></details><button id="spotlight-investigate" class="primary">Review evidence & choose an action ↗</button>`;
  $('#product-chart-grain').onchange=e=>{state.productGrain=e.target.value;renderDashboardDrivers(p,report);};
  $('#spotlight-investigate').onclick=async()=>{await investigate(p.sku,report);};
}
function decisionReadout(d){
  if(!d.completed_on)return 'Plan saved — record what you did before evaluating its impact';
  const o=d.outcome||{};
  if(o.retained_delta==null)return 'Outcome pending — mature comparable delivery evidence needed';
  if(o.retained_delta>0&&o.profit_delta<0)return 'Mixed result — more retained units, lower contribution';
  if(o.retained_delta>0&&o.profit_delta==null)return 'Retained units increased — contribution evidence is still missing';
  if(o.retained_delta>0)return 'Retained units increased — review costs and competing explanations';
  if(o.retained_delta<0)return 'Retained units fell — revisit the diagnosis and action';
  return 'Retained units unchanged — check whether the intended driver improved';
}
function decisionGuide(opportunities,records){
  return `<section class="panel decision-guide"><h2>Where should I act next?</h2><p class="small muted">These are observed product changes, not confirmed causes or completed actions. Review the evidence, choose a check or change, then track the result.</p><div class="decision-steps"><span><b>1 · Investigate</b> Understand the changed driver</span><span><b>2 · Record action</b> Save the plan and actual completion date</span><span><b>3 · Review</b> Compare retained units and contribution</span></div><div class="table-wrap"><table><thead><tr><th>Product / period</th><th>Observed change</th><th>What to check next</th><th></th></tr></thead><tbody>${opportunities.map((a,i)=>`<tr><td><strong>${esc(a.title)}</strong><br><small>${esc(sellerDate(a.start))}–${esc(sellerDate(a.end))}</small></td><td><strong class="negative">${money(a.sales_difference)} sales</strong><br><small>vs preceding four-week median</small><br><small>${a.signals.map(x=>`${esc(x.metric)} ${x.change.toFixed(1)}${esc(x.unit)}`).join(' · ')}</small></td><td>${a.signals.some(x=>/sessions/i.test(x.metric))?'Check traffic and search visibility. ':''}${a.signals.some(x=>/box|offer/i.test(x.metric))?'Verify offer eligibility and competing offers. ':'Compare availability, conversion and cancellations.'}<br><small class="muted">Protect contribution and watch mature returns.</small></td><td><button data-review-opportunity="${i}">Review evidence ↗</button></td></tr>`).join('')||'<tr><td colspan="4">No complete flagged weeks fall within these review dates. Expand the review range, or investigate a product in Overview. Missing coverage may also prevent flags.</td></tr>'}</tbody></table></div></section><section class="panel"><h2>Your saved decisions · ${records.length}</h2><p class="small muted">${records.filter(d=>!d.completed_on).length} awaiting an action record · ${records.filter(d=>d.completed_on).length} marked completed. Expand a product for the action, before/after metrics, retained-unit outcome and guardrails. Observed improvement alone does not prove your action caused it.</p></section>`;
}

const SIGNAL_METRICS=[
 {id:'sales',label:'Sales',title:'What moved sales?',type:'money',note:'Placed merchandise sales include later cancellations. Inspect the product before changing price or advertising.',rank:'Largest sales movements; without comparison data, highest sales'},
 {id:'profit',label:'Contribution',title:'Where is contribution changing?',type:'money',note:'After variable costs, before overhead and tax. Sales growth can still reduce contribution.',rank:'Largest contribution movements; without comparison data, lowest contribution'},
 {id:'sessions',label:'Traffic',title:'Which products are losing visits?',type:'number',note:'Sessions indicate product visits. Check visibility and advertising before assuming demand changed.',rank:'Largest visit declines; without comparison data, most visits'},
 {id:'unit_session_pct',label:'Units / session',title:'Where are visits producing fewer units?',type:'rate',note:'Units per 100 sessions, not unique-buyer conversion. Can exceed 100%; compare similar products and traffic.',rank:'Lowest units per 100 sessions · inspect visit counts'},
 {id:'buy_box_pct',label:'Buy Box',title:'Which products have lower offer share?',type:'rate',note:'Exposure-weighted share of measured Buy Box wins. Check offer eligibility, price and availability; a lower share alone is not a proven cause.',rank:'Lowest measured share · no universal target assumed'},
 {id:'view_order_pct',label:'View → order',title:'Are product views producing orders?',type:'rate',note:'Purchasing sessions ÷ page views. In this simulation each distinct SKU order is assigned one purchasing session and one order-producing view. This is constructed conversion evidence, not a real Amazon export.',rank:'Lowest view-to-order rate · inspect views and purchasing sessions'},
 {id:'query_clicks',label:'Search',title:'Which search terms are weakening?',type:'number',note:'Two simulated shopper queries per product. Query clicks and impressions are constructed from the existing traffic; sampled rank comes from observed query records. Missing days withhold totals.',rank:'Lowest search clicks · inspect keyword rank (higher is worse)'},
 {id:'competitor_gap_pct',label:'Competition',title:'Where are competing offers cheaper?',type:'rate',lower:true,note:'Median daily seller offer premium over a tracked competitor. Same-product and comparable-product observations are labelled separately. A comparable product cannot establish who won your Buy Box.',rank:'Highest seller price premium · quotes require complete coverage'},
 {id:'available',label:'Inventory',title:'Where is stock restricting growth?',type:'number',note:'Available units at the selected end date. Sell-through = shipped units ÷ (opening available + reserved stock + sellable receipts). Receipts include resellable returns. Stockout hours need full observation.',rank:'Most observed stockout hours, then lowest available stock · distinguish holds from physical shortages'},
 {id:'return_rate_pct',label:'Returns',title:'Are delivered products being kept?',type:'rate',lower:true,note:'Units physically returned within 30 days ÷ units delivered in this period. Withheld until the whole cohort has a complete 30-day observation window. This supports retained delivered units, our NSM.',rank:'Highest mature return rate · inspect delivered and returned units'},
 {id:'cancelled_pct',label:'Cancellations',title:'Which products are losing ordered units?',type:'rate',lower:true,note:'Cancelled units ÷ ordered units, including customer cancellations. This is not Amazon’s seller-cancelled order policy metric.',rank:'Highest cancelled-unit rate · inspect the count and denominator'}
];
function signalProducts(report,metric){
  return report.products.filter(p=>p.current[metric.id]!=null).sort((a,b)=>{
    const av=a.current[metric.id],bv=b.current[metric.id],ap=a.baseline[metric.id],bp=b.baseline[metric.id];
    if(metric.id==='sales')return ap!=null&&bp!=null?Math.abs(bv-bp)-Math.abs(av-ap):bv-av;
    if(metric.id==='profit')return ap!=null&&bp!=null?Math.abs(bv-bp)-Math.abs(av-ap):av-bv;
    if(metric.id==='available')return (b.current.stockout_hours||0)-(a.current.stockout_hours||0)||av-bv;
    if(metric.id==='sessions')return ap!=null&&bp!=null?(av-ap)-(bv-bp):bv-av;
    return metric.lower?bv-av:av-bv;
  }).slice(0,5);
}
function renderMetricExplorer(report,custom,onSelect){
  const host=$('#metric-explorer'),c=report.current,b=report.baseline;
  const m=SIGNAL_METRICS.find(m=>m.id===state.signalMetric)||SIGNAL_METRICS[0];
  const format=(v,metric=m)=>v==null?(metric.id==='competitor_gap_pct'?'Per product':'Unavailable'):metric.type==='money'?money(v):metric.type==='rate'?dashRate(v):num(v);
  const products=signalProducts(report,m);
  const context=p=>m.id==='view_order_pct'?`${num(p.current.purchasing_sessions)} purchasing sessions / ${num(p.current.page_views)} views`:m.id==='available'?`${num(p.current.shipped_units)} shipped / ${num(p.current.sellable_supply)} supply · ${dashRate(p.current.sell_through_pct)} sell-through · ${num(p.current.stockout_hours)} stockout hours`:m.id==='return_rate_pct'?`${num(p.current.returned_units)} returned / ${num(p.current.delivered_units)} delivered · ${p.current.return_status}`:m.id==='competitor_gap_pct'?`${p.current.competitor_relation==='same_product'?'Same product':'Comparable product'} · us ${money(p.current.seller_offer_price)} / competitor ${money(p.current.competitor_price)}`:m.id==='query_clicks'?`${p.current.query_details?.[0]?.keyword||'No keyword'} · rank ${num(p.baseline.search_rank)} → ${num(p.current.search_rank)} · ${num(p.current.query_impressions)} impressions`:m.id==='cancelled_pct'?`${num(p.current.cancelled_units)} cancelled / ${num(p.current.units)} ordered units`:m.id==='unit_session_pct'?`${num(p.current.units)} units / ${num(p.current.sessions)} sessions`:m.id==='buy_box_pct'?`${num(p.current.sessions)} sessions · exposure-weighted share`:m.id==='profit'?`Sales ${money(p.current.sales)}`:m.id==='sales'?`${num(p.current.units)} ordered units`:`${num(p.current.units)} ordered units`;
  const direction=(current,previous)=>['competitor_gap_pct','available'].includes(m.id)?`<span class="movement muted">${current==null||previous==null?'Comparison period data missing':current===previous?'→ Unchanged':`${current>previous?'↑':'↓'} ${Math.abs(current-previous).toFixed(1)} ${m.id==='available'?'units':'pp premium'}`}</span>`:metricMovement(current,previous,!!m.lower,m.type==='rate',m.type==='money');
  host.innerHTML=`<div class="dash-panel-head"><div><h2>Product signals</h2><small>${custom?'Following custom chart dates':'Following Account sales history dates'}</small></div></div><div class="signal-tabs" role="tablist" aria-label="Product signal metrics">${SIGNAL_METRICS.map(metric=>`<button role="tab" id="signal-tab-${metric.id}" aria-controls="signal-content" aria-selected="${m.id===metric.id}" data-signal="${metric.id}"><span>${metric.label}</span><strong>${esc(metric.id==='competitor_gap_pct'?`${num(c.priced_products)} products observed`:format(c[metric.id],metric))}</strong></button>`).join('')}</div><div role="tabpanel" id="signal-content" aria-labelledby="signal-tab-${m.id}"><h3>${esc(m.id==='sales'&&b.sales==null?'Which products lead sales?':m.title)}</h3><div class="signal-total"><strong>${esc(format(c[m.id]))}</strong>${direction(c[m.id],b[m.id])}</div><div class="signal-period"><b>Current:</b> ${esc(metricPeriod(report.start,report.end))}<br><b>Comparison:</b> ${esc(metricPeriod(report.baseline_start,report.baseline_end))} · ${esc(format(b[m.id]))}</div><p class="signal-definition">${esc(m.note)}${m.id==='query_clicks'&&c.query_clicks==null?` <b>${num(c.query_covered_products)} of ${num(c.query_product_count)} products have full query coverage. Account clicks are withheld; covered product rows appear below.</b>`:''}</p><div class="signal-ranking">${esc(m.rank)}</div><div class="signal-products">${products.map(p=>`<button data-signal-sku="${esc(p.sku)}"><span><b>${esc(p.title)}</b><small>${esc(context(p))}</small></span><span><b>${esc(format(p.current[m.id]))}</b>${direction(p.current[m.id],p.baseline[m.id])}</span></button>`).join('')||'<p>No complete data for this metric in the selected dates. Check report coverage.</p>'}</div><small class="signal-hint">Select a product to inspect its drivers and next check.</small></div>`;
  host.querySelectorAll('[data-signal]').forEach(button=>{button.onclick=()=>{state.signalMetric=button.dataset.signal;renderMetricExplorer(report,custom,onSelect);host.querySelector(`[data-signal="${state.signalMetric}"]`).focus();};button.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const index=SIGNAL_METRICS.findIndex(x=>x.id===button.dataset.signal);const next=e.key==='Home'?0:e.key==='End'?SIGNAL_METRICS.length-1:(index+(e.key==='ArrowRight'?1:-1)+SIGNAL_METRICS.length)%SIGNAL_METRICS.length;host.querySelector(`[data-signal="${SIGNAL_METRICS[next].id}"]`).click();};});
  host.querySelectorAll('[data-signal-sku]').forEach(button=>button.onclick=()=>onSelect(button.dataset.signalSku));
}

function productSalesSpark(product,report){
 const grain=state.productGrain||'weekly';
 const rows=historyBuckets(product.daily_sales||[],grain),valid=rows.filter(r=>r.sales!=null);
 const width=Math.max(540,rows.length*(grain==='daily'?60:105)+120),max=Math.max(1,...valid.map(r=>r.sales)),x=i=>80+i*(width-125)/Math.max(1,rows.length-1),y=v=>165-v/max*125;
 let path='',active=false;rows.forEach((r,i)=>{if(r.sales==null){active=false;return;}path+=`${active&&!r.partial?'L':'M'}${x(i)},${y(r.sales)} `;active=!r.partial;});
 const svg=`<svg viewBox="0 0 ${width} 240" width="${width}" height="240" role="img" aria-label="${esc(product.title)} ordered sales in rupees by ${grain}; horizontal axis date, vertical axis ordered sales"><text x="80" y="18">Ordered sales (₹)</text>${[0,.5,1].map(t=>`<line x1="80" x2="${width-45}" y1="${y(t*max)}" y2="${y(t*max)}" stroke="#d9e3db"/><text x="70" y="${y(t*max)+4}" text-anchor="end">${shortMoney(t*max)}</text>`).join('')}<line x1="80" x2="80" y1="40" y2="165" stroke="#849a8b"/><line x1="80" x2="${width-45}" y1="165" y2="165" stroke="#849a8b"/><path d="${path}" fill="none" stroke="#27664f" stroke-width="2"/>${rows.map((r,i)=>`<text x="${x(i)}" y="191" text-anchor="middle">${esc(chartDateRange(r.date,r.end))}${r.partial?' *':''}</text>${r.sales==null?'':`<circle cx="${x(i)}" cy="${y(r.sales)}" r="4" fill="${r.partial?'#ab751f':'#27664f'}" tabindex="0"><title>${sellerDate(r.date)} - ${sellerDate(r.end)}: ${money(r.sales)}${r.partial?' · Partial period':''}</title></circle>`}`).join('')}<text x="${width/2}" y="222" text-anchor="middle">Date · ${esc(report.start.slice(0,4))}${report.start.slice(0,4)!==report.end.slice(0,4)?'–'+esc(report.end.slice(0,4)):''}</text></svg>`;
 return `<div class="product-sales-spark"><strong>This product’s ordered sales</strong><small>Following Account sales history dates</small><label class="product-grain-label">Group product sales by<select id="product-chart-grain"><option value="daily" ${grain==='daily'?'selected':''}>Day</option><option value="weekly" ${grain==='weekly'?'selected':''}>Week</option><option value="monthly" ${grain==='monthly'?'selected':''}>Month</option></select></label><div class="product-chart-scroll" tabindex="0" aria-label="Product sales chart, scroll to see all dates">${valid.length?svg:'<p>Current period sales data missing. Choose covered dates.</p>'}</div><small>${esc(metricPeriod(report.start,report.end))} · scroll for all dates · * partial period</small><details><summary>View plotted values</summary>${rows.map(r=>`<div>${sellerDate(r.date)} - ${sellerDate(r.end)} · ${money(r.sales)}</div>`).join('')}</details></div>`;
}

async function openSimulatedCase(button){
 state.outcomeSku=button.dataset.case;
 await navigate('decisions');
}
