"""Deterministic observational diagnostics; never a causal attribution model."""
from fractions import Fraction

VERSION = 'diagnostics-1'
THRESHOLDS = {'relative_change_pct': 5, 'offer_period_pp': 5, 'offer_daily_pp': 10,
              'cancellation_pp': 2, 'low_units': 20}


def diagnose(current, baseline, daily, length):
    c, b = current, baseline
    result = {'version': VERSION, 'thresholds': dict(THRESHOLDS), 'status': 'ready',
              'summary': '', 'warnings': [], 'sales_bridge': [], 'profit_bridge': [], 'hypotheses': []}
    warnings = result['warnings']
    if not c['complete'] or not b['complete']:
        result.update(status='blocked', summary='Complete both sales periods before drawing comparisons.')
        return result
    if length % 7:
        warnings.append('These periods have different weekday mixes. Compare full weeks before interpreting demand changes.')
    if any(p.get('units') is not None and p['units'] < 20 for p in (c, b)):
        warnings.append('At least one period has fewer than 20 units. This is a small-sample review flag, not a significance test.')
    if not b['sales']:
        warnings.append('Prior sales are zero. Percentage growth is undefined; use absolute changes and check launch timing.')
    price = lambda p: Fraction(p['sales'], p['units']) if p.get('units') else None
    cp, bp = price(c), price(b)
    if cp is not None and bp is not None:
        quantity = (c['units']-b['units'])*(cp+bp)/2
        # Round only at the API boundary; assign the residual to preserve exact total paise.
        amount = round(quantity)
        result['sales_bridge'] = [dict(label='Ordered-unit factor', amount=amount),
                                  dict(label='Realised-price / mix factor', amount=c['sales']-b['sales']-amount)]
    else:
        warnings.append('Sales decomposition needs positive ordered units in both periods. It is withheld, not estimated.')
    components = [('fulfilled','Fulfilled merchandise',1),('refunds','Refunds',-1),
                  ('cogs','Cost of goods',-1),('recovered','Recovered cost',1),
                  ('fees','Net fees',-1),('ads','Advertising',-1)]
    if all(p.get(k) is not None for p in (c,b) for k,_,_ in components) and all(p.get('profit') is not None for p in (c,b)):
        result['profit_bridge'] = [dict(label=label,amount=sign*(c[k]-b[k])) for k,label,sign in components]
    else:
        warnings.append('Financial evidence is incomplete; contribution-change decomposition is unavailable.')

    def hypothesis(key,title,status,support,counter,next_check):
        result['hypotheses'].append(dict(id=key,title=title,status=status,support=support,counter=counter,next=next_check))

    def relative(key,title,cv,bv,next_check,limitation):
        if cv is None or bv is None or bv==0:
            hypothesis(key,title,'insufficient',[],['Missing comparable observations or a zero denominator.',limitation],next_check)
            return
        delta=float((cv-bv)*100/bv)
        supported=delta <= -THRESHOLDS['relative_change_pct']
        observation=f'{delta:+.1f}% relative change versus the previous period.'
        hypothesis(key,title,'supported' if supported else 'not supported',
                   [observation] if supported else [],[limitation] if supported else [observation,'No decline of at least 5% in this metric.',limitation],next_check)

    relative('traffic','Traffic pressure',c.get('sessions'),b.get('sessions'),
             'Check advertising delivery and listing visibility on the affected dates.',
             'Sessions alone cannot separate advertising, organic visibility, or market demand.')
    relative('intensity','Purchase-intensity pressure',c.get('unit_session_pct'),b.get('unit_session_pct'),
             'Check offer price, listing changes and product expectations.',
             'Units per session is not unique-buyer conversion; this association does not identify a cause.')
    relative('price','Realised-price pressure',cp,bp,
             'Compare promotion dates, discounts and actual merchandise per unit.',
             'The realised-price factor may include discounts and mix; it is not proof that list price changed.')
    offer_before=b.get('buy_box_pct');offer_now=c.get('buy_box_pct')
    shocks=[r for r in daily if offer_before is not None and r.get('buy_box_pct') is not None
            and offer_before-r['buy_box_pct'] >= THRESHOLDS['offer_daily_pp']]
    if offer_before is None or offer_now is None:
        hypothesis('offer','Featured Offer pressure','insufficient',[],['Complete exposure and win counts are required.'],
                   'Upload compatible daily exposure counts for both periods.')
    else:
        change=offer_now-offer_before
        support=[]
        if change <= -THRESHOLDS['offer_period_pp']:support.append(f'Weighted offer share fell {abs(change):.1f} percentage points.')
        support.extend(f"{r['date']}: offer share {r['buy_box_pct']:.1f}%, at least 10 points below the previous-period share." for r in shocks)
        counter=['Daily dips versus a period average can reflect exposure mix; eligibility and competing offers are unobserved.']
        if change > -THRESHOLDS['offer_period_pp']:counter.append('The full-period share did not fall by at least 5 percentage points; any daily pressure was not sustained across the period.')
        hypothesis('offer','Featured Offer pressure','supported' if support else 'not supported',support,counter,
                   'Inspect the flagged dates in Seller Central; verify eligibility and competing offers before repricing.')
    zero=c.get('inventory_zero_days');hours=c.get('stockout_hours')
    hypothesis('stock','Availability pressure','insufficient' if zero is None else 'supported' if zero or hours else 'not supported',
               ([f'{zero} day(s) ended with zero available stock.'] if zero else [])+([f'{hours:.1f} observed intraday stockout hours despite any positive closing stock.'] if hours else []),
               ['Closing-stock observations cannot establish or exclude intraday shortages.'] + ([] if zero else ['No zero closing-stock signal is available.']),
               'Check sellable versus reserved stock, intraday availability and replenishment dates.')
    cc,bc=c.get('cancelled_pct'),b.get('cancelled_pct')
    change=cc-bc if cc is not None and bc is not None else None
    supported=change is not None and change >= THRESHOLDS['cancellation_pp']
    hypothesis('cancellation','Cancellation pressure','insufficient' if change is None else 'supported' if supported else 'not supported',
               [f'Cancelled-unit rate rose {change:.1f} percentage points.'] if supported else [],
               ['Cancellations do not subtract from placed sales. This is a fulfilment/economic signal, not an additive sales-loss factor.'] + ([] if supported else ['No comparable increase of at least 2 percentage points was established.']),
               'Inspect cancellation reasons and fulfilment delays, including partial cancellations.')
    delta=c['sales']-b['sales']
    pd=c['profit']-b['profit'] if c.get('profit') is not None and b.get('profit') is not None else None
    supported=[h for h in result['hypotheses'] if h['status']=='supported']
    missing=any(h['status']=='insufficient' for h in result['hypotheses']) or pd is None
    if delta<0 and pd is not None and pd>0:
        summary='Sales fell but contribution rose. Inspect the economics before trying to recover all lost sales.'
    elif delta>0 and pd is not None and pd<0:
        summary='Sales rose but contribution fell. Check the cost of this growth before scaling it.'
    elif pd is not None and pd<0:
        summary='Contribution fell. Review the financial breakdown even if placed sales are stable.'
    elif c.get('profit') is not None and c['profit']<0:
        summary='Contribution is negative. Check whether the current economics are sustainable.'
    elif supported:
        summary=f'{len(supported)} plausible pressure signal(s). Check competing explanations before taking action.'
    elif missing:
        summary='Evidence is incomplete. No supported explanation can be established from the available signals.'
    elif b['sales'] and abs(delta/b['sales'])<0.05:
        summary='No material sales change or pressure signal at the configured thresholds. Monitor; no corrective action is implied.'
    else:
        summary='The sales change remains unresolved by these pressure checks. Investigate other changes before acting.'
    result['summary']=summary
    warnings.append('Review thresholds are heuristics, not statistical significance or causal confidence. Competitor prices, listing changes and return reasons require additional evidence.')
    return result
