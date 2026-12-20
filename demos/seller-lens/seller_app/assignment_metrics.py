"""Assignment evidence metrics. No scenario IDs or answer keys enter calculations."""
from statistics import median
from .journey import retained
from datetime import date,timedelta


def enrich_assignment(store,workspace,current,baseline,products,start,end,b_start,b_end):
    queries=store.records(workspace,'search');market=store.records(workspace,'market')
    for result,a,z in [(current,start,end),(baseline,b_start,b_end)]:
        result['returned_units']=None;result['return_rate_pct']=None
        cohort=retained(store,workspace,a,z)
        if cohort['status']=='mature':
            result['returned_units']=cohort['returned_units'];result['return_rate_pct']=cohort['returned_units']*100/cohort['delivered_units'] if cohort['delivered_units'] else None
        for p in products:
            target=p['current'] if result is current else p['baseline'];sku=p['sku']
            qr=[r for r in queries if r['sku']==sku and a<=r['date']<=z]
            mr=[r for r in market if r['sku']==sku and a<=r['date']<=z]
            n=(date.fromisoformat(z)-date.fromisoformat(a)).days+1
            target['query_observed_days']=len({r['date'] for r in qr});target['query_details']=[]
            for keyword in sorted({r['keyword'] for r in qr}):
                rr=[r for r in qr if r['keyword']==keyword];complete=len({r['date'] for r in rr})==n and store.covered(workspace,'search',a,z)
                target['query_details'].append(dict(keyword=keyword,rank=median(r['rank'] for r in rr),impressions=sum(r['impressions'] for r in rr),clicks=sum(r['clicks'] for r in rr),days=len(rr),complete=complete))
            complete=bool(target['query_details']) and all(r['complete'] for r in target['query_details'])
            target['query_clicks']=sum(r['clicks'] for r in qr) if complete else None
            target['query_impressions']=sum(r['impressions'] for r in qr) if complete else None
            target['search_rank']=target['query_details'][0]['rank'] if complete else None
            valid=[r for r in mr if r.get('seller_offer_price') and r.get('competitor_price')]
            target['market_observed_days']=len({r['date'] for r in valid})
            # Compare like-for-like quote series only; switching competitor invalidates the gap summary.
            identities={(r.get('competitor_id'),r['relation']) for r in valid}
            mc=len(valid)==n and len(identities)==1 and store.covered(workspace,'market',a,z)
            target['competitor_gap_pct']=median((r['seller_offer_price']-r['competitor_price'])*100/r['competitor_price'] for r in valid) if mc else None
            target['competitor_price']=median(r['competitor_price'] for r in valid) if mc else None
            target['seller_offer_price']=median(r['seller_offer_price'] for r in valid) if mc else None
            target['competitor_relation']=next(iter(identities))[1] if mc else None
            target['competitor_id']=next(iter(identities))[0] if mc else None
            cohort=retained(store,workspace,a,z,sku)
            target['returned_units']=cohort['returned_units'] if cohort['status']=='mature' else None
            target['return_rate_pct']=cohort['returned_units']*100/cohort['delivered_units'] if cohort['status']=='mature' and cohort['delivered_units'] else None
            target['retained_units']=cohort['retained_units'];target['delivered_units']=cohort['delivered_units'];target['return_status']=cohort['status']
        pp=[p['current'] if result is current else p['baseline'] for p in products]
        result['query_covered_products']=sum(p['query_clicks'] is not None for p in pp)
        result['query_product_count']=len(pp)
        result['query_clicks']=sum(p['query_clicks'] for p in pp) if pp and all(p['query_clicks'] is not None for p in pp) else None
        result['query_impressions']=sum(p['query_impressions'] for p in pp) if pp and all(p['query_impressions'] is not None for p in pp) else None
        result['competitor_gap_pct']=None # no misleading average across distinct products
        result['priced_products']=sum(p['competitor_gap_pct'] is not None for p in pp)
