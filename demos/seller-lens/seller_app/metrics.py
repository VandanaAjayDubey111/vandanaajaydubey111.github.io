"""Shared, evidence-first calculations. Money is integer paise throughout."""
from datetime import date, timedelta
from .diagnostics import diagnose
from .journey import retained,placement_retained
from decimal import Decimal, ROUND_HALF_UP


def pct(n,d):return n*100/d if d else None
def difference(current,baseline):return current-baseline if current is not None and baseline is not None else None
def ratio_money(n,d):return int((Decimal(n)/Decimal(d)).quantize(Decimal('1'),rounding=ROUND_HALF_UP)) if d else None
def days(start,end):
    a,b=date.fromisoformat(start),date.fromisoformat(end)
    return [(a+timedelta(days=i)).isoformat() for i in range((b-a).days+1)]


class Calculator:
    def __init__(self,store,workspace):
        self.store=store;self.workspace=workspace
        self.data={k:store.records(workspace,k) for k in ['sales_daily','sales_lines','traffic','inventory','finance']}
        self.sales_kind='sales_lines' if self.data['sales_lines'] else 'sales_daily'
        self.sales=self.data[self.sales_kind]
        self.skus=sorted({r['sku'] for rows in self.data.values() for r in rows if r['sku']!='UNALLOCATED'})
        self.history=store.history(workspace)
    def covered(self,kind,start,end):
        spans=[(r['start'],r['end']) for r in self.history if r['kind']==kind and r['active'] and r['complete']]
        return all(any(a<=d<=b for a,b in spans) for d in days(start,end))
    def period(self,start,end,sku=None):
        dates=days(start,end);selected=[sku] if sku else self.skus
        rows=[r for r in self.sales if start<=r['date']<=end and (not sku or r['sku']==sku)]
        complete=self.covered(self.sales_kind,start,end)
        total=sum(r['sales'] for r in rows)
        orders=len({r['order_id'] for r in rows}) if self.sales_kind=='sales_lines' and complete else None
        def count(field):return sum(r[field] for r in rows) if complete and rows and all(r.get(field) is not None for r in rows) else None
        units=count('units');cancelled=count('cancelled_units')
        result={'sales':total if complete else None,'observed_sales':total,'complete':complete,'orders':orders,'aov':ratio_money(total,orders) if orders is not None else None,'units':units,'cancelled_units':cancelled,'cancelled_pct':pct(cancelled,units) if cancelled is not None else None,'sessions':None,'unit_session_pct':None,'buy_box_pct':None,'profit':None,'fulfilled':None,'refunds':None,'inventory_zero_days':None,'available':None,'sources':sorted({r['_import'] for r in rows}),'row_count':len(rows),'finance_status':'missing or incomplete'}
        optional={}
        for kind in ['traffic','inventory','finance']:
            family_skus=selected+(['UNALLOCATED'] if kind=='finance' and not sku and any(r['sku']=='UNALLOCATED' for r in self.data[kind]) else [])
            rr=[r for r in self.data[kind] if start<=r['date']<=end and r['sku'] in family_skus]
            # Optional sources require explicit daily rows for each selected product.
            covered=self.covered(kind,start,end) and bool(family_skus) and {(r['date'],r['sku']) for r in rr}=={(d,s) for d in dates for s in family_skus}
            optional[kind]=(rr,covered)
            if covered:result['sources']+=sorted({r['_import'] for r in rr})
        traffic,tc=optional['traffic']
        if tc:
            sessions=sum(r['sessions'] for r in traffic);result['sessions']=sessions
            result['unit_session_pct']=pct(units,sessions) if units is not None else None
            if all(r.get('offer_wins') is not None and r.get('offer_exposures') is not None for r in traffic):result['buy_box_pct']=pct(sum(r['offer_wins'] for r in traffic),sum(r['offer_exposures'] for r in traffic))
        inventory,ic=optional['inventory']
        if ic:
            result['inventory_zero_days']=len({r['date'] for r in inventory if r['available']==0})
            result['available']=sum(r['available'] for r in inventory if r['date']==end)
        finance,fc=optional['finance']
        if fc and all(r['complete'] for r in finance):
            sums={f:sum(r[f] for r in finance) for f in ['fulfilled','refunds','cogs','recovered','fees','ads']}
            result['profit']=sums['fulfilled']-sums['refunds']-sums['cogs']+sums['recovered']-sums['fees']-sums['ads']
            result.update(sums);result['finance_status']='complete supplied components'
        result['period_days']=len(dates)
        result['daily_sales']=ratio_money(total,len(dates)) if complete else None
        result['daily_units']=units/len(dates) if units is not None else None
        result['realised_unit_price']=ratio_money(total,units) if complete and units else None
        result['contribution_margin_pct']=pct(result['profit'],result['fulfilled']) if result['profit'] is not None else None
        if tc and all(r.get('purchasing_sessions') is not None and r.get('page_views') is not None for r in traffic):
            result['purchasing_sessions']=sum(r['purchasing_sessions'] for r in traffic)
            result['page_views']=sum(r['page_views'] for r in traffic)
            result['view_order_pct']=pct(result['purchasing_sessions'],result['page_views'])
            result['session_conversion_pct']=pct(result['purchasing_sessions'],sessions)
        if ic and all(all(r.get(f) is not None for f in ['opening_sellable','received_sellable','shipped_units']) for r in inventory):
            supply=sum(r['opening_sellable'] for r in inventory if r['date']==start)+sum(r['received_sellable'] for r in inventory)
            result['shipped_units']=sum(r['shipped_units'] for r in inventory)
            result['sell_through_pct']=pct(result['shipped_units'],supply)
            result['sellable_supply']=supply
        if ic and all(r.get('coverage_minutes')==1440 and r.get('stockout_minutes') is not None for r in inventory):
            result['stockout_hours']=sum(r['stockout_minutes'] for r in inventory)/60
        return result


def evidence(current,baseline):
    notes=[]
    def add(title,detail,action):notes.append({'title':title,'detail':detail,'next':action})
    if not current['complete'] or not baseline['complete']:
        add('Comparison needs complete sales reports','One or both periods lack confirmed sales coverage. Observed rows are not a complete-period total.','Import the missing sales dates or choose two covered periods.')
        return notes
    if baseline['sales']==0:add('No nonzero baseline','A percentage change is undefined when prior sales are zero.','Inspect launch timing and compare absolute sales.')
    if current['units'] is not None and current['units']<20:add('Small sample','Fewer than 20 ordered units are present in the selected period; this is a review flag, not a statistical significance test.','Use a longer complete period before changing price or advertising.')
    if current['sessions'] is not None and baseline['sessions'] is not None:
        if current['sessions']<baseline['sessions']:add('Traffic declined',f"Sessions changed from {baseline['sessions']:,} to {current['sessions']:,}.",'Check listing visibility and advertising delivery; these records do not identify the cause.')
        else:add('Traffic held or increased',f"Sessions changed from {baseline['sessions']:,} to {current['sessions']:,}.",'Compare units per session and price before assuming a visibility issue.')
    else:add('Traffic evidence missing','Sessions are unavailable or do not cover every selected product-day.','Upload a complete daily traffic report.')
    if current['unit_session_pct'] is not None and baseline['unit_session_pct'] is not None and current['unit_session_pct']<baseline['unit_session_pct']:
        add('Units per session declined',f"{baseline['unit_session_pct']:.1f}% → {current['unit_session_pct']:.1f}%. This is units per session, not unique-buyer conversion.",'Check offer price, listing changes and product expectations.')
    if current['buy_box_pct'] is not None and baseline['buy_box_pct'] is not None and current['buy_box_pct']<baseline['buy_box_pct']:
        add('Featured Offer share declined',f"{baseline['buy_box_pct']:.1f}% → {current['buy_box_pct']:.1f}% across supplied measured exposures.",'Inspect eligibility and competing offers in Seller Central; this association is not proof of lost sales.')
    elif current['buy_box_pct'] is None:add('Buy Box evidence unavailable','Exposure and win counts are missing or incomplete.','Provide compatible measured exposure counts; a percentage alone cannot be safely averaged.')
    if current['inventory_zero_days']:
        add('Zero closing stock observed',f"At least one selected product ended {current['inventory_zero_days']} day(s) with zero available units.",'Check replenishment and reserved stock; closing snapshots do not establish intraday stockout duration.')
    elif current['available'] is None:add('Inventory evidence missing','No complete daily closing-stock series is available.','Upload inventory observations before ruling out an availability issue.')
    if current['cancelled_pct'] is not None and baseline['cancelled_pct'] is not None and current['cancelled_pct']>baseline['cancelled_pct']:
        add('Cancelled-unit rate increased',f"{baseline['cancelled_pct']:.1f}% → {current['cancelled_pct']:.1f}% of ordered units, including partial cancellations.",'Inspect cancellation reasons and fulfilment delays; cancellations do not rewrite placed sales.')
    if current['profit'] is None:add('Profit is withheld','Complete financial components for every product-day are unavailable. Sales are not earnings.','Upload fulfilled revenue, refunds, COGS, recovered costs, net fees and ad spend with completeness confirmed.')
    return notes


def overview(store,workspace,start=None,end=None,baseline_start=None,baseline_end=None):
    calc=Calculator(store,workspace)
    if not calc.sales:return {'empty':True,'history':calc.history,'products':[]}
    if not end:end=max(r['date'] for r in calc.sales)
    if not start:start=(date.fromisoformat(end)-timedelta(days=6)).isoformat()
    dates=days(start,end)
    if not dates or len(dates)>366:raise ValueError('Choose an ordered period of 1–366 days.')
    b_end=(date.fromisoformat(start)-timedelta(days=1)).isoformat()
    b_start=(date.fromisoformat(start)-timedelta(days=len(dates))).isoformat()
    if baseline_start or baseline_end:
        if not baseline_start or not baseline_end:raise ValueError('Supply both comparison dates.')
        comparison_days=days(baseline_start,baseline_end)
        if not comparison_days or len(comparison_days)>366:raise ValueError('Choose a comparison period of 1–366 days with the start before the end.')
        if baseline_end>=start:raise ValueError('Comparison must end before the current period starts.')
        b_start,b_end=baseline_start,baseline_end
    current=calc.period(start,end);baseline=calc.period(b_start,b_end)
    delta=difference(current['sales'],baseline['sales'])
    products=[]
    # Daily diagnostics only needs offer observations, not all financial/sales aggregates.
    offer_days={sku:[] for sku in calc.skus}
    if calc.covered('traffic',start,end):
        for row in calc.data['traffic']:
            if start<=row['date']<=end and row['sku'] in offer_days:
                wins,exposures=row.get('offer_wins'),row.get('offer_exposures')
                offer_days[row['sku']].append({'date':row['date'],'buy_box_pct':pct(wins,exposures) if wins is not None and exposures is not None else None})
    for sku in calc.skus:
        c=calc.period(start,end,sku);b=calc.period(b_start,b_end,sku);diff=difference(c['sales'],b['sales'])
        title=next((r.get('title') for rows in calc.data.values() for r in rows if r['sku']==sku and r.get('title')),sku)
        products.append({'sku':sku,'title':title,'current':c,'baseline':b,'delta':diff,'delta_pct':pct(diff,b['sales']) if diff is not None else None,'evidence':evidence(c,b),'diagnosis':diagnose(c,b,offer_days[sku],len(dates))})
    for p in products:
        by_day={}
        for row in calc.sales:
            if row['sku']==p['sku'] and start<=row['date']<=end:by_day[row['date']]=by_day.get(row['date'],0)+row['sales']
        p['daily_sales']=[{'date':day,'sales':by_day.get(day,0) if calc.covered(calc.sales_kind,day,day) else None} for day in dates]
    from .assignment_metrics import enrich_assignment
    enrich_assignment(store,workspace,current,baseline,products,start,end,b_start,b_end)
    products.sort(key=lambda p:(p['delta'] if p['delta'] is not None else 0,p['sku']))
    return {'empty':False,'start':start,'end':end,'baseline_start':b_start,'baseline_end':b_end,'current':current,'baseline':baseline,'change':{'sales':delta,'sales_pct':pct(delta,baseline['sales']) if delta is not None else None},'products':products,'history':calc.history,'daily':[{'date':d,**calc.period(d,d)} for d in dates],'evidence':evidence(current,baseline),'sales_kind':calc.sales_kind,'retention':retained(store,workspace,start,end),'baseline_retention':retained(store,workspace,b_start,b_end)}


def review_decision(store,workspace,decision):
    a,b=date.fromisoformat(decision['start']),date.fromisoformat(decision['end'])
    anchor=date.fromisoformat(decision['completed_on']) if decision.get('completed_on') else b
    start=(anchor+timedelta(days=1)).isoformat();end=(anchor+timedelta(days=(b-a).days+1)).isoformat()
    current=Calculator(store,workspace).period(start,end,decision['sku'])
    baseline=decision['snapshot'];delta=difference(current['sales'],baseline.get('sales'))
    from .assignment_metrics import enrich_assignment
    enrich_assignment(store,workspace,{}, {},[dict(sku=decision['sku'],current=current,baseline=dict(baseline))],start,end,decision['start'],decision['end'])
    delivery=retained(store,workspace,start,end,decision['sku'])
    previous_delivery=retained(store,workspace,decision['start'],decision['end'],decision['sku'])
    placed_after=placement_retained(store,workspace,start,end,decision['sku'])
    placed_before=placement_retained(store,workspace,decision['start'],decision['end'],decision['sku'])
    if placed_after is not None and placed_before is not None:delivery,previous_delivery=placed_after,placed_before
    result={'start':start,'end':end,'current':current,'delta':None,'retention':delivery,
            'baseline_retention':decision.get('retention_snapshot'), 'latest_baseline_retention':previous_delivery,
            'retained_delta':difference(delivery['retained_units'],previous_delivery['retained_units']),
            'window_basis':'after recorded completion' if decision.get('completed_on') else 'after investigation; action not recorded as completed',
            'caveat':'Before/after observations do not establish that the action caused the change. ±5% is a descriptive tolerance, not statistical significance.'}
    if not current['complete'] or delta is None:return dict(result,status='awaiting evidence')
    change=pct(delta,baseline['sales'])
    status='no material sales change' if change is not None and abs(change)<=5 else 'sales increased' if delta>0 else 'sales decreased' if delta<0 else 'sales unchanged'
    return dict(result,status=status,delta=delta,delta_pct=change,profit_delta=difference(current['profit'],baseline.get('profit')))
