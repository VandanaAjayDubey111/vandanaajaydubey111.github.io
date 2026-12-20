"""Data-driven discovery, delivery-cohort outcomes and evidence timelines."""
import calendar
from datetime import date,timedelta
from statistics import median


def retained(store,workspace,start,end,sku=None):
    rows=[r for r in store.records(workspace,'retention') if start<=r['date']<=end and (sku is None or r['sku']==sku)]
    covered=store.covered(workspace,'retention',start,end)
    maturity=(date.fromisoformat(end)+timedelta(days=30)).isoformat()
    complete=bool(rows) and covered and all(r['complete'] and r['observed_through']>=maturity for r in rows)
    delivered=sum(r['delivered_units'] for r in rows)
    returns=sum(r['returned_units'] for r in rows)
    customer_complete=bool(rows) and all(r.get('customer_id') for r in rows)
    customers=len({r['customer_id'] for r in rows if r['delivered_units']>r['returned_units']}) if customer_complete else None
    return dict(start=start,end=end,status='mature' if complete else 'provisional' if rows else 'unavailable',
                delivered_units=delivered if covered else None,observed_retained_units=delivered-returns if rows else None,
                retained_units=delivered-returns if complete else None,returned_units=returns if complete else None,
                customers=customers if complete else None,coverage=covered,mature_after=maturity,
                observed_through=min((r['observed_through'] for r in rows),default=None),
                sources=sorted({r['_import'] for r in rows}),
                note='Delivery-date cohort; 30-day received-return window. Snapshot data cannot recreate earlier knowledge. Keeping is a value proxy, not proof of satisfaction.')


def monthly_nsm(store,workspace):
    rows=store.records(workspace,'retention');out=[]
    for month in sorted({r['date'][:7] for r in rows}):
        y,m=map(int,month.split('-'));end=f'{month}-{calendar.monthrange(y,m)[1]:02d}'
        out.append(dict(month=month,**retained(store,workspace,month+'-01',end)))
    return out


def discovery(store,workspace):
    from .metrics import Calculator
    calc=Calculator(store,workspace)
    if not calc.sales:return dict(start=None,end=None,weeks=[],alerts=[],nsm=monthly_nsm(store,workspace))
    complete_spans=[r for r in calc.history if r['kind']==calc.sales_kind and r['active'] and r['complete']]
    end=date.fromisoformat(max([r['date'] for r in calc.sales]+[r['end'] for r in complete_spans]))
    start=max(date.fromisoformat(min([r['date'] for r in calc.sales]+[r['start'] for r in complete_spans])),end-timedelta(days=89))
    monday=start+timedelta(days=(7-start.weekday())%7);periods=[]
    while monday+timedelta(days=6)<=end:
        periods.append((monday.isoformat(),(monday+timedelta(days=6)).isoformat()));monday+=timedelta(days=7)
    weeks=[];alerts=[]
    for sku in calc.skus:
        history=[]
        title=next((r.get('title') for r in calc.sales if r['sku']==sku and r.get('title')),sku)
        for a,b in periods:
            p=calc.period(a,b,sku);signals=[];prior=history[-4:]
            if len(prior)==4 and p['complete'] and all(x['metrics']['complete'] for x in prior):
                for field,label,threshold in [('sales','sales',20),('sessions','sessions',20),('buy_box_pct','Buy Box share',10)]:
                    vals=[x['metrics'][field] for x in prior]
                    if p[field] is None or any(v is None for v in vals):continue
                    base=median(vals)
                    if not base:continue
                    delta=p[field]-base if field=='buy_box_pct' else (p[field]/base-1)*100
                    if delta<=-threshold:signals.append(dict(metric=label,change=delta,unit='pp' if field=='buy_box_pct' else '%',baseline=base))
                if signals:
                    salesbase=median(x['metrics']['sales'] for x in prior)
                    alerts.append(dict(sku=sku,title=title,start=a,end=b,signals=signals,sales=p['sales'],sales_difference=p['sales']-salesbase,contribution=p['profit'],baseline_start=prior[0]['start'],baseline_end=prior[-1]['end']))
            history.append(dict(start=a,end=b,metrics=p))
        weeks.extend(dict(sku=sku,**r) for r in history)
    alerts.sort(key=lambda a:(a['sales_difference'],a['sku'],a['start']))
    return dict(start=start.isoformat(),end=end.isoformat(),weeks=weeks,alerts=alerts,nsm=monthly_nsm(store,workspace),
                note='90-day scan: full Monday–Sunday weeks only; compare with preceding four complete weeks. Review flags: sales/sessions down ≥20%, offer share down ≥10 points. Heuristics, not causal or significance tests.')


def investigation(store,workspace,sku,start,end,baseline_start=None,baseline_end=None):
    from .metrics import Calculator,overview,days,pct
    report=overview(store,workspace,start,end,baseline_start,baseline_end)
    product=next((p for p in report.get('products',[]) if p['sku']==sku),None)
    if not product:raise ValueError('Select a known product.')
    calc=Calculator(store,workspace);b=product['baseline'];c=product['current']
    market={r['date']:r for r in store.records(workspace,'market') if r['sku']==sku}
    inventory={r['date']:r for r in calc.data['inventory'] if r['sku']==sku}
    traffic={r['date']:r for r in calc.data['traffic'] if r['sku']==sku}
    sales={}
    for r in calc.sales:
        if r['sku']==sku:sales[r['date']]=sales.get(r['date'],0)+r['sales']
    timeline=[]
    for d in days(report['baseline_start'],report['baseline_end'])+days(start,end):
        t=traffic.get(d,{});m=market.get(d,{});inv=inventory.get(d,{})
        timeline.append(dict(date=d,period='current' if d>=start else 'baseline',sales=sales.get(d,0) if calc.covered(calc.sales_kind,d,d) else None,
             sessions=t.get('sessions'),offer_share=pct(t['offer_wins'],t['offer_exposures']) if t.get('offer_wins') is not None and t.get('offer_exposures') is not None else None,
             keyword=m.get('keyword'),rank=m.get('rank'),competitor_price=m.get('competitor_price'),relation=m.get('relation'),available=inv.get('available'),stockout_minutes=inv.get('stockout_minutes'),coverage_minutes=inv.get('coverage_minutes'),
             sources=sorted({r['_import'] for r in [t,m,inv] if r.get('_import')})))
    hypotheses=list(product['diagnosis']['hypotheses'])
    before=[r for r in timeline if r['period']=='baseline'];after=[r for r in timeline if r['period']=='current']
    ranks_before=[r for r in before if r['rank'] is not None];ranks_after=[r for r in after if r['rank'] is not None]
    same_keyword={r['keyword'] for r in ranks_before+ranks_after}
    if len(ranks_before)==len(before) and len(ranks_after)==len(after) and len(same_keyword)==1 and store.covered(workspace,'market',report['baseline_start'],end):
        change=median(r['rank'] for r in ranks_after)-median(r['rank'] for r in ranks_before)
        hypotheses.insert(0,dict(id='search',title='Search visibility pressure',status='supported' if change>=3 else 'not supported',support=[f'Median position for {next(iter(same_keyword))} moved {change:+.1f} places (higher is worse).'],counter=['One tracked keyword cannot separate overall demand, advertising or organic causes.'],next='Inspect query impressions, clicks and listing history for the affected dates.'))
    else:
        hypotheses.append(dict(id='search',title='Search visibility pressure',status='insufficient',support=[],counter=['Complete comparable observations for the same tracked keyword are unavailable.'],next='Upload dated keyword observations for both periods.'))
    if c.get('competitor_price') is not None and b.get('competitor_price') is not None and c.get('competitor_id')==b.get('competitor_id') and c.get('competitor_relation')==b.get('competitor_relation'):
        cheaper=c['competitor_price']<b['competitor_price']
        hypotheses.append(dict(id='competitor_price',title='Competitive price pressure',status='supported' if cheaper else 'not supported',support=[f"Tracked {c['competitor_relation']} median quote moved from INR {b['competitor_price']/100:.1f} to INR {c['competitor_price']/100:.1f}."] if cheaper else [],counter=['A comparable-product quote cannot identify the winner of this ASIN Buy Box. Quoted price excludes unobserved delivery/promotion differences.'],next='Compare like-for-like offer, delivery terms and margin before any price change.'))
    supported=[h for h in hypotheses if h['status']=='supported'];other=[h for h in hypotheses if h['status']!='supported']
    recommendation=supported[0]['next'] if supported else 'Check missing evidence and longer-term context before changing the offer.'
    narrative=product['diagnosis']['summary']
    # Timing clue from matched days; never infer that chronology alone proves cause.
    length=len(after);first_traffic=None;first_offer=None
    if length==len(before) and length%7==0 and all(p['sessions'] is not None and p['buy_box_pct'] is not None for p in [b,c]):
        for old,new in zip(before,after):
            if old['sessions'] and new['sessions'] is not None and new['sessions']<=old['sessions']*0.8 and first_traffic is None:first_traffic=new['date']
            if b['buy_box_pct'] is not None and new['offer_share'] is not None and new['offer_share']<=b['buy_box_pct']-10 and first_offer is None:first_offer=new['date']
    timing=None
    if first_traffic and first_offer and first_traffic<first_offer:
        timing=f'Traffic weakened on {first_traffic}, before the offer-share dip on {first_offer}. The later dip cannot alone explain the start of the decline.'
    if timing:narrative='Traffic weakened before a separate offer-share disruption. Investigate both signals.'
    economic=c['profit'] is not None and b['profit'] is not None and c['profit']<b['profit']
    if economic and c['sales'] is not None and b['sales'] is not None and c['sales']>=b['sales']:
        recommendation='Review the contribution breakdown before scaling sales or repeating a promotion.'
    return dict(product=product,start=start,end=end,baseline_start=report['baseline_start'],baseline_end=report['baseline_end'],timeline=timeline,
                summary=narrative,timing=timing,recommendation=recommendation,hypotheses=supported+other,
                retention=retained(store,workspace,start,end,sku),baseline_retention=retained(store,workspace,report['baseline_start'],report['baseline_end'],sku),
                limitations=['Competitor observations distinguish same-product offers from comparable products. Comparable products do not establish who won this product’s Buy Box.',
                'Per-day rows are observations, not proof of complete optional-source coverage. Missing values remain blank.',
                'This view uses the currently supplied snapshots, not a historical replay. Final-known demo data includes later corrections.'])


def placement_retained(store,workspace,start,end,sku):
    """Optional order-date linkage follows a placed cohort through later delivery."""
    from .metrics import Calculator
    all_rows=[r for r in store.records(workspace,'retention') if r['sku']==sku]
    p=Calculator(store,workspace).period(start,end,sku)
    if not p['complete'] or p['units'] is None or p['cancelled_units'] is None:return None
    if p['units']!=p['cancelled_units'] and (not all_rows or any(not r.get('order_date') for r in all_rows)):return None
    rows=[r for r in all_rows if r.get('order_date') and start<=r['order_date']<=end]
    delivered=sum(r['delivered_units'] for r in rows);returned=sum(r['returned_units'] for r in rows)
    last=max((r['date'] for r in rows),default=end)
    maturity=(date.fromisoformat(last)+timedelta(days=30)).isoformat()
    reconciled=p['complete'] and p['units'] is not None and p['cancelled_units'] is not None and p['units']==delivered+p['cancelled_units']
    coverage=store.covered(workspace,'retention',start,max(end,last))
    all_cancelled=p['units']==p['cancelled_units'] and delivered==0
    if all_cancelled:maturity=end
    mature=reconciled and coverage and (all_cancelled or bool(rows) and all(r['complete'] and r['observed_through']>=maturity for r in rows))
    return dict(start=start,end=end,basis='order-placement cohort',status='mature' if mature else 'provisional',
                delivered_units=delivered,observed_retained_units=delivered-returned,retained_units=delivered-returned if mature else None,
                returned_units=returned if mature else None,customers=len({r['customer_id'] for r in rows if r['delivered_units']>r['returned_units']}) if mature and all(r.get('customer_id') for r in rows) else None,
                mature_after=maturity,observed_through=min((r['observed_through'] for r in rows),default=None),coverage=coverage,reconciled=reconciled,
                note='Original order dates link the cohort to later deliveries. Final result requires delivered + cancelled units to reconcile to placed units and full return observations. This weekly diagnostic is not the monthly delivery-based NSM.')
