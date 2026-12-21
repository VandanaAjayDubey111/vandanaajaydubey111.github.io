/* ==========================================================================
   Vandana Ajay Dubey — PM Portfolio (v8)
   Strict 1-to-1 Project Focus · Unobstructed Ank Main Showcase ·
   Directional Origin Journey Flow · In-Card Switchers · TVS Impact Tabs
   ========================================================================== */

(() => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced) document.documentElement.classList.add('js-motion');

  /* ---------- 1. Fast Numeric Preloader (000 -> 100) + Hero Opening Choreography ---------- */
  const preloader = document.getElementById('preloader');
  const preCount = document.getElementById('preloader-count');
  const preBar = document.getElementById('preloader-bar');

  function triggerHeroEntrance() {
    document.documentElement.classList.add('hero-ready', 'hero-intro-playing');
    setTimeout(() => {
      document.documentElement.classList.remove('hero-intro-playing');
    }, 1250);
  }

  function triggerMastheadWave() {
    const mh = document.getElementById('hero-masthead');
    if (!mh || prefersReduced) return;
    mh.classList.remove('is-waving');
    void mh.offsetWidth;
    mh.classList.add('is-waving');
    setTimeout(() => mh.classList.remove('is-waving'), 1200);
  }

  if (preloader) {
    if (prefersReduced) {
      preloader.classList.add('is-done');
      document.documentElement.classList.add('hero-ready');
    } else {
      const start = performance.now();
      const duration = 420;
      function tickPre(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = Math.round(eased * 100);
        if (preCount) preCount.textContent = String(val).padStart(3, '0');
        if (preBar) preBar.style.width = `${val}%`;
        if (t < 1) requestAnimationFrame(tickPre);
        else {
          setTimeout(() => {
            preloader.classList.add('is-done');
            setTimeout(triggerHeroEntrance, 340);
          }, 50);
        }
      }
      requestAnimationFrame(tickPre);
    }
  } else {
    triggerHeroEntrance();
  }

  /* ---------- 1B. Split-Letter Hero Name, Blush Typewriter & Scroll-Scrubbed Approach ---------- */
  let globalCharIdx = 0;
  document.querySelectorAll('[data-split-chars]').forEach((row) => {
    const word = row.dataset.splitChars || row.textContent.trim();
    row.innerHTML = [...word]
      .map((ch) => {
        if (ch === ' ') return '<span class="ch-space" aria-hidden="true"></span>';
        const d = (globalCharIdx++ * 26);
        return `<span class="ch" style="--ch-delay:${d}ms">${ch}</span>`;
      })
      .join('');
  });

  const twEl = document.getElementById('typewriter-text');
  const twBtn = document.getElementById('hero-typewriter');
  const twRoles = [
    'Product Manager · Digital Lending (~₹6 Cr/mo @ TVS Credit)',
    'Co-Builder of Ank (useank.in) · Privacy-First AI Finance',
    'Human-in-the-Loop AI Workflows & Guardrails',
    'IIM Bodh Gaya MBA · Open to exploring the world :D'
  ];
  let twTimer = null;
  let rIdx = 0;
  let cIdx = twRoles[0].length;
  let deleting = true;

  function tickTw() {
    if (!twEl) return;
    const full = twRoles[rIdx];
    if (deleting) {
      cIdx--;
      twEl.textContent = full.slice(0, cIdx);
      if (cIdx <= 0) {
        deleting = false;
        rIdx = (rIdx + 1) % twRoles.length;
        twTimer = setTimeout(tickTw, 240);
        return;
      }
      twTimer = setTimeout(tickTw, 24);
    } else {
      cIdx++;
      twEl.textContent = full.slice(0, cIdx);
      if (cIdx >= full.length) {
        deleting = true;
        twTimer = setTimeout(tickTw, 2100);
        return;
      }
      twTimer = setTimeout(tickTw, 40);
    }
  }

  if (twEl && !prefersReduced) {
    twTimer = setTimeout(tickTw, 1700);
  }
  twBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    clearTimeout(twTimer);
    rIdx = (rIdx + 1) % twRoles.length;
    cIdx = twRoles[rIdx].length;
    deleting = true;
    if (twEl) twEl.textContent = twRoles[rIdx];
    playTone(540, 0.14, 'triangle', 0.2);
    if (!prefersReduced) twTimer = setTimeout(tickTw, 2400);
  });

  // Airy Crystal Wind-Chime HTML5 <audio> Engine (Muted OFF by default — soft pentatonic wind chimes!)
  let sfxEnabled = false;
  const wavCache = new Map();
  const chimeNotes = [
    [{ f: 783.99, d: 0.65, t: 0, a: 0.24 }, { f: 1174.66, d: 0.72, t: 0.055, a: 0.16 }],
    [{ f: 880.00, d: 0.65, t: 0, a: 0.22 }, { f: 1318.51, d: 0.72, t: 0.06, a: 0.16 }],
    [{ f: 1046.50, d: 0.68, t: 0, a: 0.21 }, { f: 1567.98, d: 0.75, t: 0.05, a: 0.15 }],
    [{ f: 1174.66, d: 0.68, t: 0, a: 0.2 }, { f: 1760.00, d: 0.76, t: 0.06, a: 0.14 }]
  ];
  let chimeStep = 0;

  function buildWavUrl(notes) {
    const sr = 22050;
    const totalSec = Math.max(...notes.map((n) => (n.t || 0) + n.d)) + 0.08;
    const numSamples = Math.ceil(sr * totalSec);
    const buf = new ArrayBuffer(44 + numSamples * 2);
    const v = new DataView(buf);
    const str = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
    str(0, 'RIFF');
    v.setUint32(4, 36 + numSamples * 2, true);
    str(8, 'WAVE');
    str(12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, sr, true);
    v.setUint32(28, sr * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    str(36, 'data');
    v.setUint32(40, numSamples * 2, true);

    const mix = new Float32Array(numSamples);
    notes.forEach(({ f, d, t = 0, a = 0.22 }) => {
      const s0 = Math.floor(t * sr);
      const len = Math.floor(d * sr);
      for (let i = 0; i < len && s0 + i < numSamples; i++) {
        const dt = i / sr;
        // Soft velvet attack + airy long chime decay + subtle breeze shimmer
        const attack = Math.min(1, dt / 0.028);
        const smoothAttack = attack * attack * (3 - 2 * attack);
        const decay = Math.exp(-dt * (4.4 / d));
        const shimmer = 1 + 0.06 * Math.sin(2 * Math.PI * 3.8 * dt);
        const fundamental = Math.sin(2 * Math.PI * f * dt);
        const harmonic2 = 0.14 * Math.sin(2 * Math.PI * f * 2.0 * dt) * Math.exp(-dt * 5.5);
        const chimePartial = 0.11 * Math.sin(2 * Math.PI * f * 2.756 * dt) * Math.exp(-dt * 8.5);
        mix[s0 + i] += (fundamental + harmonic2 + chimePartial) * smoothAttack * decay * shimmer * a;
      }
    });
    for (let i = 0; i < numSamples; i++) {
      const clamped = Math.max(-0.92, Math.min(0.92, mix[i]));
      v.setInt16(44 + i * 2, clamped * 32767, true);
    }
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    }
    return 'data:audio/wav;base64,' + btoa(bin);
  }

  function playWavKey(key, notes) {
    if (!sfxEnabled) return;
    try {
      let url = wavCache.get(key);
      if (!url) {
        url = buildWavUrl(notes);
        wavCache.set(key, url);
      }
      const audio = new Audio(url);
      audio.volume = 0.72;
      audio.play().catch(() => {});
    } catch (_) {}
  }

  function playTone() {
    const idx = chimeStep % chimeNotes.length;
    chimeStep++;
    playWavKey(`wc_${idx}`, chimeNotes[idx]);
  }

  function playChime() {
    playWavKey('wind_breeze_full', [
      { f: 783.99, d: 0.9, t: 0.0, a: 0.2 },
      { f: 1046.5, d: 0.95, t: 0.09, a: 0.2 },
      { f: 1174.66, d: 0.95, t: 0.19, a: 0.19 },
      { f: 1318.51, d: 1.05, t: 0.30, a: 0.18 },
      { f: 1567.98, d: 1.15, t: 0.42, a: 0.17 },
      { f: 2093.0, d: 1.25, t: 0.56, a: 0.14 }
    ]);
  }

  const scrubEl = document.getElementById('scrub-words');
  const accentWords = new Set(['Vandana', 'Ajay', 'Dubey', 'TVS', 'Credit', 'Services', '~₹6', 'Cr/month', 'Ank', 'IIM', 'Bodh', 'Gaya']);
  let wordSpans = [];
  if (scrubEl) {
    const rawWords = scrubEl.textContent.trim().split(/\s+/);
    scrubEl.innerHTML = rawWords
      .map((w) => {
        const clean = w.replace(/[.,—”"()]/g, '');
        const acc = accentWords.has(clean) ? ' is-accent' : '';
        return `<span class="w${acc}${prefersReduced ? ' is-lit' : ''}">${w}</span>`;
      })
      .join(' ');
    wordSpans = [...scrubEl.querySelectorAll('.w')];
  }

  /* ---------- 2. Gamified Playable 0 -> 1 PM Loop (STRICT 1-TO-1: 1 Stage = 1 Project) ---------- */
  const pmOrder = ['tvs', 'dazzl', 'pronto', 'ank'];
  const pmNodesData = {
    tvs: {
      tag: '01 · DISCOVER & SCALE · TVS CREDIT SERVICES',
      title: 'Scaled 0-to-1 Personal Loans to ~₹6 Cr/mo',
      desc: 'Instead of pouring budget into more cold leads, I diagnosed Leads → Disbursal cohort drop-offs and tightened borrower-fit filtering — lifting conversion on flat lead volume alongside a Jan 2026 voice lead-qualification rollout.',
      riskDesc: 'The tempting trap was buying more top-of-funnel leads — which inflates CAC and clogs telesales agents with low-intent calls instead of fixing conversion leaks.',
      signals: [
        { name: 'Funnel Diagnostics', pct: 96 },
        { name: '0→1 Scale Rigor', pct: 94 }
      ],
      kpis: [
        { val: '+4.6 pp', label: 'Monthly disbursal-to-lead lift' },
        { val: '4.5× YoY', label: 'Monthly disbursal volume growth' }
      ],
      primaryLabel: 'See TVS Credit Experience ↓',
      primaryType: 'scroll',
      primaryTarget: '#experience',
      secondaryLabel: 'Read TVS Credit Trade-Off ↓',
      secondaryType: 'tradeoff',
      secondaryTarget: 0
    },
    dazzl: {
      tag: '02 · DEFINE & AI GUARDRAILS · DAZZL',
      title: 'Dazzl — AI Beauty Passport & Skill Loop',
      desc: 'Audited 214 reviews across 5 platforms and proved ~3 in 4 service misses weren’t forgetfulness — they were execution gaps. Designed a confidence-gated LLM passport (≥0.85 verbatim quote gate + <92% auto-freeze pilot).',
      riskDesc: 'Shipping an unverified LLM summary risks hallucinated allergies or skin preferences — one bad beauty appointment permanently kills trust and repeat retention.',
      signals: [
        { name: 'AI Guardrail Design', pct: 97 },
        { name: 'User Discovery', pct: 93 }
      ],
      kpis: [
        { val: '214 Reviews', label: 'Audited across 5 platforms' },
        { val: '≥0.85 Gate', label: 'Confidence + verbatim quote check' }
      ],
      primaryLabel: 'Inspect Dazzl Case Sheet →',
      primaryType: 'drawer',
      primaryTarget: 'dazzl',
      secondaryLabel: 'Try Live Demo ↗',
      secondaryType: 'url',
      secondaryTarget: 'https://dazzl-fv1.netlify.app'
    },
    pronto: {
      tag: '03 · PROTOTYPE & SYSTEMS · PRONTO',
      title: 'Pronto — Peak-Hour Reliability & Forecasting',
      desc: 'Nobody wants a ₹100 apology coupon when their 8 AM home-help cancels. Architected a 3-PRD reliability loop (honest slot gating, pre-committed worker supply, Zone × Hour forecasting) backed by two live clickable flows.',
      riskDesc: 'Handing out reactive coupons hides supply-side shortfalls without fixing missed morning slots — driving permanent churn back to offline domestic help.',
      signals: [
        { name: 'Marketplace Systems', pct: 95 },
        { name: 'Live Prototyping', pct: 92 }
      ],
      kpis: [
        { val: '3 PRDs', label: 'Demand, Supply & Forecasting Brain' },
        { val: '≥95% Gate', label: 'Automated fulfilment kill-switch' }
      ],
      primaryLabel: 'Try Live Demo →',
      primaryType: 'drawer',
      primaryTarget: 'pronto',
      primaryTab: 'preview',
      secondaryLabel: 'Open Pronto Case & PRDs →',
      secondaryType: 'drawer',
      secondaryTarget: 'pronto'
    },
    ank: {
      tag: '04 · SHIP 0-TO-1 LIVE · ANK',
      title: 'Ank — Privacy-First AI Personal Finance',
      desc: 'Co-built a live Early Access app (useank.in) for Indian bank, credit-card, and UPI PDFs with zero logins, zero OTPs, and zero SMS access — owning user journeys, HITL override rules, and ruthless statement QA.',
      riskDesc: 'Asking for bank logins or silently overwriting manual category edits breaks consumer trust instantly — especially with sensitive Indian household finances.',
      signals: [
        { name: 'HITL AI Trust UX', pct: 98 },
        { name: 'Live 0→1 Shipping', pct: 96 }
      ],
      kpis: [
        { val: 'HITL Rules', label: 'Manual edits always outrank AI' },
        { val: 'Early Access', label: 'Live across Web & Mobile' }
      ],
      primaryLabel: 'Try Live Demo (useank.in) ↗',
      primaryType: 'url',
      primaryTarget: 'https://useank.in',
      secondaryLabel: 'Inspect Ank Case Sheet →',
      secondaryType: 'drawer',
      secondaryTarget: 'ank'
    }
  };

  const pmSpotlight = document.getElementById('pm-spotlight');
  const pmNodeBtns = [...document.querySelectorAll('[data-pm-node]')];
  const pmStage = document.getElementById('pm-stage');
  const pmTilt = document.getElementById('pm-stage-tilt');
  const stageBurstLayer = document.getElementById('stage-burst-layer');
  const stageQuestPill = document.getElementById('stage-quest-pill');
  const stageQuestLabel = document.getElementById('stage-quest-label');
  const questSegs = [...document.querySelectorAll('#quest-segs i')];
  const hubRingFg = document.getElementById('hub-ring-fg');
  const pmCoreHub = document.getElementById('pm-core-hub');
  const hubMainTxt = document.getElementById('hub-main-txt');
  const hubSubTxt = document.getElementById('hub-sub-txt');
  const autoTourBtn = document.getElementById('pm-autotour');
  const sfxBtn = document.getElementById('pm-sfx-toggle');
  const visitedStages = new Set(['tvs']);
  let loopCelebrated = false;
  let autoTourTimer = null;
  let activePmKey = 'tvs';
  let activeSpotLens = 'shipped';

  function spawnStageBurst() {
    if (!stageBurstLayer || !pmStage) return;
    const colors = ['#FBD0D9', '#C6ECE5', '#F3DEC5', '#E9CCF0', '#FFFFFF'];
    const r = pmStage.getBoundingClientRect();
    [0.25, 0.5, 0.75].forEach((fx) => {
      for (let i = 0; i < 10; i++) {
        const dot = document.createElement('span');
        dot.className = 'burst-dot';
        const ang = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
        const dist = 36 + Math.random() * 72;
        dot.style.left = `${r.width * fx}px`;
        dot.style.top = `${r.height * 0.36}px`;
        dot.style.background = colors[i % colors.length];
        dot.style.setProperty('--bx', `${(Math.cos(ang) * dist).toFixed(1)}px`);
        dot.style.setProperty('--by', `${(Math.sin(ang) * dist).toFixed(1)}px`);
        stageBurstLayer.appendChild(dot);
        setTimeout(() => dot.remove(), 720);
      }
    });
  }

  function updateLoopQuestProgress() {
    const count = visitedStages.size;
    questSegs.forEach((s, idx) => s.classList.toggle('is-lit', idx < count));
    if (hubRingFg) {
      const circ = 283;
      hubRingFg.style.strokeDashoffset = `${Math.round(circ * (1 - count / 4))}`;
    }
    if (count >= 4) {
      stageQuestPill?.classList.add('is-shipped');
      pmCoreHub?.classList.add('is-shipped');
      if (stageQuestLabel) stageQuestLabel.textContent = '★ 4 / 4 · FULL 0→1 LOOP EXPLORED!';
      if (hubMainTxt) hubMainTxt.textContent = '✓ 4/4';
      if (hubSubTxt) hubSubTxt.textContent = 'SHIPPED!';
      if (!loopCelebrated) {
        loopCelebrated = true;
        spawnStageBurst();
        playChime();
      }
    } else {
      if (stageQuestLabel) stageQuestLabel.textContent = `0→1 PM LOOP · ${count} / 4 EXPLORED`;
      if (hubSubTxt) hubSubTxt.textContent = `${count} / 4 LOOP`;
    }
  }

  function runSpotAction(type, target, tab) {
    if (type === 'drawer') openProjectDrawer(target, tab || 'overview');
    else if (type === 'url') window.open(target, '_blank', 'noopener,noreferrer');
    else if (type === 'scroll') document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
    else if (type === 'tradeoff') {
      renderTradeoff(Number(target));
      document.getElementById('product-calls')?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function replaySlide(el, dir = 'right') {
    if (!el || prefersReduced) return;
    if (el._slideCleanup) {
      el.removeEventListener('animationend', el._slideCleanup);
      el._slideCleanup = null;
    }
    el.classList.remove('slide-from-right', 'slide-from-left');
    void el.offsetWidth;
    const cls = dir === 'left' ? 'slide-from-left' : 'slide-from-right';
    el.classList.add(cls);
    const onEnd = (e) => {
      if (e.target !== el) return;
      el.classList.remove(cls);
      el._slideCleanup = null;
    };
    el._slideCleanup = onEnd;
    el.addEventListener('animationend', onEnd, { once: true });
  }

  let hasRenderedPmOnce = false;
  function renderPmSpotlight(key, dirOverride) {
    const data = pmNodesData[key];
    if (!data || !pmSpotlight) return;
    const prevIdx = pmOrder.indexOf(activePmKey);
    const nextIdx = pmOrder.indexOf(key);
    const dir = dirOverride || (nextIdx < prevIdx ? 'left' : 'right');
    activePmKey = key;
    activeSpotLens = 'shipped';
    visitedStages.add(key);

    pmNodeBtns.forEach((b) => {
      b.classList.toggle('is-active', b.dataset.pmNode === key);
      if (visitedStages.has(b.dataset.pmNode)) b.classList.add('is-visited');
    });

    pmSpotlight.dataset.tone = key;

    pmSpotlight.innerHTML = `
      <div>
        <div class="pm-spot-head">
          <div class="pm-spot-tag">${data.tag}</div>
          <div class="spot-lens-toggle" role="tablist" aria-label="Spotlight lens">
            <button type="button" class="spot-lens-btn is-active" data-spot-lens="shipped">What Shipped</button>
            <button type="button" class="spot-lens-btn" data-spot-lens="risk">The Risk</button>
          </div>
        </div>
        <h3 class="pm-spot-title">${data.title}</h3>
        <p class="pm-spot-desc" id="pm-spot-desc">${data.desc}</p>
        <div class="pm-spot-bars">
          ${data.signals.map((s) => `
            <div class="spot-bar-item">
              <div class="spot-bar-top"><span>${s.name}</span><span>${s.pct}%</span></div>
              <div class="spot-bar-track"><div class="spot-bar-fill" data-fill-pct="${s.pct}"></div></div>
            </div>
          `).join('')}
        </div>
        <div class="pm-spot-metrics">
          ${data.kpis.map((k, idx) => `<div class="pm-spot-kpi ${idx === 0 ? 'spot-kpi-a' : 'spot-kpi-b'}"><strong>${k.val}</strong><span>${k.label}</span></div>`).join('')}
        </div>
      </div>
      <div class="pm-spot-actions">
        <button type="button" class="pill-btn pill-wine" id="spot-primary">${data.primaryLabel}</button>
        <button type="button" class="pill-btn pill-white-elevated" id="spot-secondary">${data.secondaryLabel}</button>
      </div>
    `;

    // Animate PM Craft Signal bars smoothly on render
    requestAnimationFrame(() => {
      pmSpotlight.querySelectorAll('.spot-bar-fill').forEach((bar) => {
        bar.style.width = `${bar.dataset.fillPct}%`;
      });
    });

    // Playable "What Shipped" vs "The Risk" micro-toggle inside Spotlight
    pmSpotlight.querySelectorAll('[data-spot-lens]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lens = btn.dataset.spotLens;
        if (lens === activeSpotLens) return;
        activeSpotLens = lens;
        pmSpotlight.querySelectorAll('[data-spot-lens]').forEach((b) => b.classList.toggle('is-active', b === btn));
        const descEl = document.getElementById('pm-spot-desc');
        if (descEl) {
          descEl.textContent = lens === 'risk' ? data.riskDesc : data.desc;
          replaySlide(descEl, lens === 'risk' ? 'right' : 'left');
        }
        playTone(lens === 'risk' ? 420 : 580, 0.13, 'triangle', 0.19);
      });
    });

    if (hasRenderedPmOnce) {
      replaySlide(pmSpotlight, dir);
      playTone(460 + nextIdx * 65, 0.15, 'triangle', 0.2);
    }
    hasRenderedPmOnce = true;
    updateLoopQuestProgress();

    document.getElementById('spot-primary')?.addEventListener('click', () =>
      runSpotAction(data.primaryType, data.primaryTarget, data.primaryTab)
    );
    document.getElementById('spot-secondary')?.addEventListener('click', () =>
      runSpotAction(data.secondaryType, data.secondaryTarget, data.secondaryTab)
    );
  }

  function stopAutoTour() {
    if (!autoTourTimer) return;
    clearInterval(autoTourTimer);
    autoTourTimer = null;
    autoTourBtn?.classList.remove('is-on');
    autoTourBtn?.setAttribute('aria-pressed', 'false');
    if (autoTourBtn) autoTourBtn.textContent = '▶ Auto-Tour';
  }

  autoTourBtn?.addEventListener('click', () => {
    if (autoTourTimer) {
      stopAutoTour();
      return;
    }
    autoTourBtn.classList.add('is-on');
    autoTourBtn.setAttribute('aria-pressed', 'true');
    autoTourBtn.textContent = '❚❚ Pause Tour';
    const stepNext = () => {
      const idx = pmOrder.indexOf(activePmKey);
      renderPmSpotlight(pmOrder[(idx + 1) % pmOrder.length], 'right');
    };
    stepNext();
    autoTourTimer = setInterval(stepNext, 3000);
  });

  sfxBtn?.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    sfxBtn.classList.toggle('is-on', sfxEnabled);
    sfxBtn.setAttribute('aria-pressed', String(sfxEnabled));
    sfxBtn.textContent = sfxEnabled ? '🔊 Chimes: ON' : '🔇 Chimes';
    if (sfxEnabled) {
      playWavKey('wind_breeze_on', [
        { f: 1046.5, d: 0.85, t: 0.0, a: 0.2 },
        { f: 1318.51, d: 0.9, t: 0.10, a: 0.19 },
        { f: 1567.98, d: 0.95, t: 0.22, a: 0.18 },
        { f: 2093.0, d: 1.05, t: 0.35, a: 0.15 }
      ]);
    }
  });

  pmNodeBtns.forEach((b) => b.addEventListener('click', () => { stopAutoTour(); renderPmSpotlight(b.dataset.pmNode); }));
  document.getElementById('pm-prev-node')?.addEventListener('click', () => {
    stopAutoTour();
    const idx = pmOrder.indexOf(activePmKey);
    renderPmSpotlight(pmOrder[(idx - 1 + pmOrder.length) % pmOrder.length], 'left');
  });
  document.getElementById('pm-next-node')?.addEventListener('click', () => {
    stopAutoTour();
    const idx = pmOrder.indexOf(activePmKey);
    renderPmSpotlight(pmOrder[(idx + 1) % pmOrder.length], 'right');
  });
  renderPmSpotlight('tvs');

  if (pmStage && pmTilt && !prefersReduced) {
    pmStage.addEventListener('pointermove', (e) => {
      const rect = pmStage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      pmTilt.style.transform = `rotateX(${(-ny * 4).toFixed(2)}deg) rotateY(${(nx * 5).toFixed(2)}deg)`;
    });
    pmStage.addEventListener('pointerleave', () => {
      pmTilt.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
  }

  /* ---------- 3. Timed Multi-Section Scroll + Cursor Ribbons & Ank Scale ---------- */
  const progressBar = document.getElementById('scroll-progress-bar');
  const navWrap = document.getElementById('nav-wrap');
  const ribbons = [...document.querySelectorAll('.ribbon-svg')].map((svg) => {
    const path = svg.querySelector('.scroll-ribbon-path');
    const len = path ? path.getTotalLength() : 0;
    if (path) {
      path.style.strokeDasharray = `${len}`;
      path.style.strokeDashoffset = prefersReduced ? '0' : `${len}`;
    }
    return { svg, path, len };
  });

  if (!prefersReduced) {
    window.addEventListener('pointermove', (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 32;
      const ny = (e.clientY / window.innerHeight - 0.5) * 18;
      ribbons.forEach((r, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        r.svg.style.transform = `translate3d(${(nx * dir).toFixed(1)}px, ${(ny * dir).toFixed(1)}px, 0)`;
      });
    }, { passive: true });
  }

  const reelCard = document.getElementById('reel-card');
  const reelWrap = document.getElementById('reel-stage-wrap');
  let scrollTicking = false;

  function onScrollFrame() {
    scrollTicking = false;
    const scrollY = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollY / maxScroll) * 100)) : 0;
    if (progressBar) progressBar.style.width = `${pct}%`;
    if (navWrap) navWrap.classList.toggle('is-scrolled', scrollY > 18);

    if (!prefersReduced) {
      const vh = window.innerHeight;
      ribbons.forEach(({ svg, path, len }) => {
        if (!path || !len) return;
        const rect = svg.getBoundingClientRect();
        const startY = vh * 0.96;
        const endY = vh * 0.22;
        const p = Math.min(1, Math.max(0, (startY - rect.top) / (startY - endY)));
        path.style.strokeDashoffset = `${(len * (1 - p)).toFixed(1)}`;
      });

      if (reelCard && reelWrap) {
        const rect = reelWrap.getBoundingClientRect();
        const centerRatio = 1 - Math.abs((rect.top + rect.height / 2) - vh * 0.52) / (vh * 0.72);
        const clamped = Math.min(1, Math.max(0, centerRatio));
        reelCard.style.setProperty('--reel-scale', (0.93 + clamped * 0.07).toFixed(4));
      }

      if (scrubEl && wordSpans.length) {
        const rect = scrubEl.getBoundingClientRect();
        const p = Math.min(1, Math.max(0.08, (vh * 0.88 - rect.top) / (vh * 0.58 + rect.height * 0.4)));
        const litCount = Math.round(p * wordSpans.length);
        wordSpans.forEach((sp, i) => sp.classList.toggle('is-lit', i < litCount));
      }
    }
  }

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScrollFrame);
    }
  }, { passive: true });
  onScrollFrame();

  /* ---------- 4. Kinetic Text-Scramble on Featured Work Headers ---------- */
  const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  function scrambleReveal(el) {
    if (prefersReduced || el.dataset.scrambled === '1') return;
    el.dataset.scrambled = '1';
    const textSpan = el.querySelector('.title-text');
    const target = el.dataset.scramble || (textSpan ? textSpan.textContent : '');
    if (!textSpan || !target) return;
    let frame = 0;
    const total = 14;
    function step() {
      const revealCount = Math.floor((frame / total) * target.length);
      let out = '';
      for (let i = 0; i < target.length; i++) {
        const ch = target[i];
        if (ch === ' ' || ch === '—' || ch === '&' || i < revealCount) out += ch;
        else out += CHARS[Math.floor(Math.random() * CHARS.length)];
      }
      textSpan.textContent = out;
      frame++;
      if (frame <= total) requestAnimationFrame(step);
      else textSpan.textContent = target;
    }
    requestAnimationFrame(step);
  }

  if ('IntersectionObserver' in window) {
    const scrambleObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            scrambleReveal(e.target);
            scrambleObs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.25 }
    );
    document.querySelectorAll('[data-scramble]').forEach((el) => scrambleObs.observe(el));
  }

  /* ---------- 5. Working 60s Brief / Full Portfolio Toggle (Auto-Scrolls Cleanly!) ---------- */
  const depthBtns = [...document.querySelectorAll('[data-set-depth]')];
  const briefBannerEl = document.getElementById('brief-banner');
  const toastEl = document.getElementById('mode-toast');
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), 2200);
  }

  function setDepth(depth, announce = true) {
    document.documentElement.setAttribute('data-view-depth', depth);
    depthBtns.forEach((btn) => {
      if (btn.classList.contains('depth-btn')) {
        const on = btn.dataset.setDepth === depth;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', String(on));
      }
    });

    // Always bring the user directly to the Brief summary (or top of Full Portfolio)
    if (announce) {
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
      if (depth === 'brief' && briefBannerEl) {
        briefBannerEl.classList.add('is-pulsing');
        setTimeout(() => briefBannerEl.classList.remove('is-pulsing'), 1100);
      }
    }
  }

  depthBtns.forEach((btn) => btn.addEventListener('click', () => setDepth(btn.dataset.setDepth, true)));

  /* ---------- 6. Full-Screen MENU Overlay ---------- */
  const menuOverlay = document.getElementById('menu-overlay');
  const menuOpen = document.getElementById('menu-open');
  const menuClose = document.getElementById('menu-close');

  function openMenu() {
    menuOverlay?.classList.add('is-open');
    menuOverlay?.setAttribute('aria-hidden', 'false');
    menuOpen?.setAttribute('aria-expanded', 'true');
    document.body.classList.add('no-scroll');
  }

  function closeMenu() {
    menuOverlay?.classList.remove('is-open');
    menuOverlay?.setAttribute('aria-hidden', 'true');
    menuOpen?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('no-scroll');
  }

  menuOpen?.addEventListener('click', openMenu);
  menuClose?.addEventListener('click', closeMenu);
  document.querySelectorAll('[data-menu-link]').forEach((a) => a.addEventListener('click', closeMenu));

  /* ---------- 7. Ank Showcase Switcher (App UI · HD Video w/ Explicit Sound · Live HITL Sandbox · Architecture) ---------- */
  const ankReelImg = document.getElementById('ank-reel-img');
  const ankImagePanel = document.getElementById('ank-image-panel');
  const ankVideoPanel = document.getElementById('ank-video-panel');
  const ankSandboxPanel = document.getElementById('ank-sandbox-panel');
  const ankDemoVideo = document.getElementById('ank-demo-video');
  const ankSoundBtn = document.getElementById('ank-sound-toggle');
  const ankPlayBtn = document.getElementById('ank-play-video-btn');
  const ankSandboxBtn = document.getElementById('ank-open-sandbox-btn');
  const ankLiveLink = document.getElementById('ank-live-link');
  const ankZoomArchBtn = document.getElementById('ank-zoom-arch-btn');

  const ankImgs = {
    cover: { src: 'assets/images/ank-deck-cover.png', alt: 'Ank — Privacy-first AI personal finance app live on web', caption: 'Ank — Live Early Access UI (useank.in)' },
    arch: { src: 'assets/images/ank-architecture.png?v=9', alt: 'Ank — System Architecture Overview', caption: 'Ank — System Architecture Overview' }
  };
  let activeAnkVisual = 'cover';

  function swapImgSmooth(imgEl, nextSrc, nextAlt) {
    if (!imgEl || imgEl.getAttribute('src') === nextSrc) return;
    imgEl.classList.add('is-fading');
    setTimeout(() => {
      imgEl.src = nextSrc;
      if (nextAlt) imgEl.alt = nextAlt;
      imgEl.classList.remove('is-fading');
    }, 140);
  }

  function syncSoundButton() {
    if (!ankSoundBtn || !ankDemoVideo) return;
    const muted = ankDemoVideo.muted || ankDemoVideo.volume === 0;
    ankSoundBtn.textContent = muted ? '🔇 Unmute Sound' : '🔊 Sound: ON';
  }

  ankSoundBtn?.addEventListener('click', () => {
    if (!ankDemoVideo) return;
    ankDemoVideo.muted = !ankDemoVideo.muted;
    if (!ankDemoVideo.muted) ankDemoVideo.volume = 1.0;
    syncSoundButton();
  });
  ankDemoVideo?.addEventListener('volumechange', syncSoundButton);

  const ankVisualOrder = ['cover', 'video', 'sandbox', 'arch'];
  function switchAnkVisual(key, autoplay = false) {
    const prevIdx = ankVisualOrder.indexOf(activeAnkVisual);
    const nextIdx = ankVisualOrder.indexOf(key);
    const dir = nextIdx < prevIdx ? 'left' : 'right';
    activeAnkVisual = key;
    document.querySelectorAll('[data-ank-visual]').forEach((b) => {
      const on = b.dataset.ankVisual === key;
      b.classList.toggle('is-active', on);
      if (b.getAttribute('role') === 'tab') b.setAttribute('aria-selected', String(on));
    });

    ankImagePanel?.classList.toggle('is-active', key === 'cover' || key === 'arch');
    ankVideoPanel?.classList.toggle('is-active', key === 'video');
    ankSandboxPanel?.classList.toggle('is-active', key === 'sandbox');

    if (key === 'video') {
      replaySlide(ankVideoPanel, dir);
      if (ankDemoVideo) {
        ankDemoVideo.muted = false;
        ankDemoVideo.volume = 1.0;
        syncSoundButton();
        if (autoplay) {
          ankDemoVideo.play().catch(() => {
            // If browser autoplay policy blocks unmuted play, start muted & let 1-click button unmute
            ankDemoVideo.muted = true;
            syncSoundButton();
            ankDemoVideo.play().catch(() => {});
          });
        }
      }
      return;
    }

    if (ankDemoVideo && !ankDemoVideo.paused) ankDemoVideo.pause();
    if (key === 'sandbox') {
      replaySlide(ankSandboxPanel, dir);
      return;
    }

    replaySlide(ankImagePanel, dir);
    const item = ankImgs[key] || ankImgs.cover;
    swapImgSmooth(ankReelImg, item.src, item.alt);

    const isArch = key === 'arch';
    if (ankImagePanel) ankImagePanel.dataset.cursor = isArch ? 'ZOOM ⤢' : 'OPEN LIVE ↗';
    if (ankPlayBtn) ankPlayBtn.hidden = isArch;
    if (ankSandboxBtn) ankSandboxBtn.hidden = isArch;
    if (ankLiveLink) ankLiveLink.hidden = isArch;
    if (ankZoomArchBtn) ankZoomArchBtn.hidden = !isArch;
  }

  document.querySelectorAll('[data-ank-visual]').forEach((btn) => {
    btn.addEventListener('click', () => switchAnkVisual(btn.dataset.ankVisual, btn.dataset.ankVisual === 'video'));
  });

  ankPlayBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    switchAnkVisual('video', true);
  });

  ankSandboxBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    switchAnkVisual('sandbox', false);
  });

  // Live Ank HITL Sandbox Logic
  const sbReviewRow = document.getElementById('sb-review-row');
  const sbReviewNote = document.getElementById('sb-review-note');
  const sbQueueBox = document.getElementById('sb-queue-box');
  const sbQueueCount = document.getElementById('sb-queue-count');
  const sbStatusMsg = document.getElementById('sb-status-msg');
  const sbPicks = [...document.querySelectorAll('[data-sb-cat]')];

  sbPicks.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.sbCat;
      sbPicks.forEach((b) => b.classList.toggle('is-picked', b === btn));
      sbReviewRow?.classList.add('is-resolved');
      if (sbReviewNote) sbReviewNote.textContent = `✓ Locked to "${cat}" — manual rule now permanently overrides AI on future uploads.`;
      if (sbQueueBox) sbQueueBox.classList.add('is-clear');
      if (sbQueueCount) sbQueueCount.textContent = '0 Pending ✓';
      if (sbStatusMsg) sbStatusMsg.innerHTML = `<strong>Rule Saved:</strong> "UPI / RAJU ENTERPRISES" → <strong>${cat}</strong> will never be silently overwritten by AI.`;
      showToast(`Ank HITL Rule Saved: Always → ${cat}`);
    });
  });

  document.getElementById('sb-reset')?.addEventListener('click', () => {
    sbPicks.forEach((b) => b.classList.remove('is-picked'));
    sbReviewRow?.classList.remove('is-resolved');
    if (sbReviewNote) sbReviewNote.textContent = 'Low AI confidence (62%) — click a tag to teach Ank (manual rule always overrides AI):';
    if (sbQueueBox) sbQueueBox.classList.remove('is-clear');
    if (sbQueueCount) sbQueueCount.textContent = '1 Pending';
    if (sbStatusMsg) sbStatusMsg.innerHTML = 'Click any category on <strong>UPI / RAJU ENTERPRISES</strong> to see Ank’s HITL override lock in.';
  });

  // Full-Screen Lightbox (Used ONLY for Architecture Diagram zoom!)
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCap = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');

  function openLightbox(src, caption) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = caption || 'Expanded visual';
    if (lightboxCap) lightboxCap.textContent = caption || '';
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  }

  function closeLightbox() {
    lightbox?.classList.remove('is-open');
    lightbox?.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  }

  ankZoomArchBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    openLightbox(ankImgs.arch.src, ankImgs.arch.caption);
  });

  // Clicking the main Ank image: on Live App UI -> opens https://useank.in; on Architecture -> zooms full screen!
  ankImagePanel?.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    if (activeAnkVisual === 'arch') {
      openLightbox(ankImgs.arch.src, ankImgs.arch.caption);
    } else {
      window.open('https://useank.in', '_blank', 'noopener,noreferrer');
    }
  });

  lightboxClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });

  const ankTabBtns = [...document.querySelectorAll('[data-ank-tab]')];
  let prevAnkTabIdx = 0;
  ankTabBtns.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.ankTab;
      const dir = idx < prevAnkTabIdx ? 'left' : 'right';
      prevAnkTabIdx = idx;
      ankTabBtns.forEach((t) => {
        const on = t.dataset.ankTab === target;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
      });
      document.querySelectorAll('[data-ank-panel]').forEach((p) => {
        const on = p.dataset.ankPanel === target;
        p.classList.toggle('is-active', on);
        if (on) replaySlide(p, dir);
      });
    });
  });

  /* ---------- 8. Featured Work Filters & In-Card Image Switcher ---------- */
  const workCards = [...document.querySelectorAll('#lusion-grid .case-showcase')];
  const filterPills = [...document.querySelectorAll('.filter-pill')];

  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const f = pill.dataset.filter;
      filterPills.forEach((p) => {
        const on = p === pill;
        p.classList.toggle('is-active', on);
        p.setAttribute('aria-selected', String(on));
      });
      let visIdx = 0;
      workCards.forEach((card) => {
        const tags = (card.dataset.tags || '').split(' ');
        const hide = f !== 'all' && !tags.includes(f);
        card.classList.toggle('is-hidden', hide);
        if (!hide) {
          card.classList.add('is-in');
          replaySlide(card, visIdx % 2 === 0 ? 'left' : 'right');
          visIdx++;
        }
      });
    });
  });

  document.querySelectorAll('[data-card-img]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const img = document.getElementById(btn.dataset.cardImg);
      if (!img) return;
      swapImgSmooth(img, btn.dataset.imgSrc);
      btn.parentElement?.querySelectorAll('.mini-sw-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  /* ---------- 9. Key Product Trade-Offs (1 Tab = 1 Project) ---------- */
  const tradeoffs = [
    {
      context: 'CONSUMER LENDING FUNNEL · TVS CREDIT SERVICES',
      headline: 'Scaling disbursals on flat monthly lead volume without burning call-centre bandwidth.',
      shortcutTitle: 'Buy more top-of-funnel leads',
      shortcutDesc: 'Flooding telesales with unqualified leads inflates acquisition spend and clogs agent capacity on low-intent calls.',
      callTitle: 'Tighten borrower-fit filtering + voice qualification',
      callDesc: 'Tracked Leads → Disbursal cohort drop-offs, tightened eligibility filtering across the funnel, and owned requirements & UAT for a Jan 2026 voice qualification rollout.',
      outcomeTitle: '+4.6 pp lift & 2.1× growth',
      outcomeDesc: 'Contributed to a +4.6 pp lift in monthly disbursal-to-lead ratio on flat lead volume and 2.1× post-rollout disbursal growth.',
      actionType: 'scroll',
      actionLabel: 'See TVS Credit Experience ↓',
      actionTarget: '#experience'
    },
    {
      context: 'HUMAN-IN-THE-LOOP AI UX · ANK (USEANK.IN)',
      headline: 'Protecting user trust when AI mislabels an Indian bank or UPI statement entry.',
      shortcutTitle: 'Add an 8-step setup survey or hide AI edits',
      shortcutDesc: 'Long onboarding questionnaires kill activation before first insight, while silent AI overrides destroy financial trust.',
      callTitle: 'Zero-friction upload + strict user-override hierarchy',
      callDesc: 'Removed non-essential demographic fields, separated SIPs from spend, routed uncertain rows to a Review Queue, and enforced rules so manual edits always override AI.',
      outcomeTitle: 'Shipped live in Early Access',
      outcomeDesc: 'Launched across web and mobile (useank.in) with zero bank logins, zero OTPs, and zero SMS permissions.',
      actionType: 'drawer',
      actionLabel: 'Inspect Ank Case Sheet →',
      actionTarget: 'ank'
    },
    {
      context: 'TWO-SIDED MARKETPLACE RELIABILITY · PRONTO',
      headline: 'Turning a backup home-help app into a reliable peak-hour daily habit.',
      shortcutTitle: 'Hand out ₹100 apology coupons on cancellations',
      shortcutDesc: 'Reactive discounts don’t fix a missed 8 AM booking — users churn back to offline domestic help permanently.',
      callTitle: '3-PRD reliability loop with honest slot gating',
      callDesc: 'Aligned Demand Reliability (honest slot gating, ≥95% kill-switch), Worker Peak-Supply (pre-committed shifts, bonus-only forfeit), and Zone × Hour Forecasting.',
      outcomeTitle: '3 PRDs + 2 Live Flows',
      outcomeDesc: 'Built end-to-end specs and clickable Demand & Worker flows you can test live inside this portfolio.',
      actionType: 'drawer',
      actionLabel: 'Try Pronto Live Demo →',
      actionTarget: 'pronto',
      actionTab: 'preview'
    }
  ];

  const tradeoffBody = document.getElementById('tradeoff-body');
  const tradeoffTabs = [...document.querySelectorAll('[data-tradeoff]')];
  let prevTradeoffIdx = 0;
  let hasRenderedTradeoffOnce = false;

  function renderTradeoff(idx) {
    const t = tradeoffs[idx];
    if (!t || !tradeoffBody) return;
    const dir = idx < prevTradeoffIdx ? 'left' : 'right';
    prevTradeoffIdx = idx;

    tradeoffTabs.forEach((b, i) => {
      const on = i === idx;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });

    const ctaHtml = t.actionType === 'drawer'
      ? `<button type="button" class="pill-btn pill-wine" id="tradeoff-cta">${t.actionLabel}</button>`
      : `<a class="pill-btn pill-wine" href="${t.actionTarget}">${t.actionLabel}</a>`;

    tradeoffBody.innerHTML = `
      <div class="tradeoff-context">${t.context}</div>
      <h3 class="tradeoff-headline">${t.headline}</h3>
      <div class="tradeoff-cols ${hasRenderedTradeoffOnce ? (dir === 'left' ? 'cols-slide-left' : 'cols-slide-right') : ''}">
        <div class="tradeoff-box" style="--stagger:0ms">
          <span class="tradeoff-label">TEMPTING SHORTCUT (REJECTED)</span>
          <strong>${t.shortcutTitle}</strong>
          <p>${t.shortcutDesc}</p>
        </div>
        <div class="tradeoff-box box-call" style="--stagger:90ms">
          <span class="tradeoff-label">MY PRODUCT CALL</span>
          <strong>${t.callTitle}</strong>
          <p>${t.callDesc}</p>
        </div>
        <div class="tradeoff-box box-outcome" style="--stagger:180ms">
          <span class="tradeoff-label">OUTCOME / ARTIFACT</span>
          <strong>${t.outcomeTitle}</strong>
          <p>${t.outcomeDesc}</p>
        </div>
      </div>
      <div class="tradeoff-actions">${ctaHtml}</div>
    `;

    if (hasRenderedTradeoffOnce) replaySlide(tradeoffBody, dir);
    hasRenderedTradeoffOnce = true;

    document.getElementById('tradeoff-cta')?.addEventListener('click', () =>
      openProjectDrawer(t.actionTarget, t.actionTab || 'overview')
    );
  }

  tradeoffTabs.forEach((b) => b.addEventListener('click', () => {
    playTone(480 + Number(b.dataset.tradeoff) * 70, 0.14, 'triangle', 0.18);
    renderTradeoff(Number(b.dataset.tradeoff));
  }));
  renderTradeoff(0);

  /* ---------- 10. Directional Origin Journey Explorer (Step 01 -> 02 -> 03) ---------- */
  const journeyStages = [
    {
      pill: 'START · STEP 01 · ORIGIN BUILD (HELLO PM A4)',
      pillClass: 'pill-tone-sand',
      title: 'GreatPM — the first draft I’m proud not to hide',
      desc: 'Every builder has a first experiment they’re tempted to sweep under the rug. GreatPM was mine — testing how AI could turn messy user interviews into crisp PM artifacts. Keeping it right here marks the real starting line before shipping Ank live.',
      actions: [
        { label: 'Inspect GreatPM Case →', type: 'drawer', target: 'greatpm', primary: true },
        { label: 'Launch Deck PDF ↗', type: 'url', target: 'assets/pdfs/GreatPM-Launch.pdf' },
        { label: 'Loom Video ↗', type: 'url', target: 'https://www.loom.com/share/ab6a3f5a31794937b204e58fc075653c' }
      ]
    },
    {
      pill: 'BUILD · STEP 02 · SYSTEMS, GUARDRAILS & LIVE DEMOS',
      pillClass: 'pill-tone-cobalt',
      title: '5 Case Studies — Less Hand-Waving, More Guardrails',
      desc: 'Graduated from early prompts to full PRDs, LLM confidence gates, offline RAG benchmarks, system architecture decks, and working clickable demos across Pronto, Dazzl, Snabbit, Seller Lens, and FundBridge.',
      actions: [
        { label: 'Browse All 5 Case Studies ↑', type: 'scroll', target: '#featured-work', primary: true },
        { label: 'Try Seller Lens Live Demo →', type: 'drawer', target: 'seller-lens', tab: 'preview' }
      ]
    },
    {
      pill: 'LIVE · STEP 03 · SHIPPED 0-TO-1 PRODUCT',
      pillClass: 'pill-tone-wine',
      title: 'Ank (useank.in) — Shipped Live Across Web & Mobile',
      desc: 'Paired 4 years of real consumer fintech instinct with hands-on AI craft to co-build and ship Ank into Early Access — built on zero-friction PDF uploads and human-in-the-loop rules that never silently overrule the user.',
      actions: [
        { label: 'Try Live Demo (useank.in) ↗', type: 'url', target: 'https://useank.in', primary: true },
        { label: 'Inspect Ank Case Sheet →', type: 'drawer', target: 'ank' }
      ]
    }
  ];

  const journeyDetail = document.getElementById('journey-detail');
  const journeyBtns = [...document.querySelectorAll('[data-journey]')];
  let prevJourneyIdx = 0;
  let hasRenderedJourneyOnce = false;

  function renderJourney(idx) {
    const st = journeyStages[idx];
    if (!st || !journeyDetail) return;
    const dir = idx < prevJourneyIdx ? 'left' : 'right';
    prevJourneyIdx = idx;

    journeyBtns.forEach((b, i) => {
      const on = i === idx;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });

    journeyDetail.innerHTML = `
      <div class="origin-copy">
        <span class="soft-pill ${st.pillClass}">${st.pill}</span>
        <h3>${st.title}</h3>
        <p>${st.desc}</p>
      </div>
      <div class="origin-btns">
        ${st.actions.map((a, i) => `<button type="button" class="pill-btn ${a.primary ? 'pill-dark' : 'pill-white-elevated'}" data-j-act="${i}">${a.label}</button>`).join('')}
      </div>
    `;

    if (hasRenderedJourneyOnce) replaySlide(journeyDetail, dir);
    hasRenderedJourneyOnce = true;

    journeyDetail.querySelectorAll('[data-j-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = st.actions[Number(btn.dataset.jAct)];
        runSpotAction(act.type, act.target, act.tab);
      });
    });
  }

  journeyBtns.forEach((b) => b.addEventListener('click', () => {
    playTone(500 + Number(b.dataset.journey) * 80, 0.14, 'triangle', 0.18);
    renderJourney(Number(b.dataset.journey));
  }));
  renderJourney(0);

  /* ---------- 11. TVS Credit Clickable Highlight Filter Tabs ---------- */
  const tvsTabs = [...document.querySelectorAll('[data-tvs-tab]')];
  const tvsItems = [...document.querySelectorAll('#tvs-list li[data-tvs-cat]')];
  let prevTvsIdx = 0;

  tvsTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      const cat = tab.dataset.tvsTab;
      const dir = idx < prevTvsIdx ? 'left' : 'right';
      prevTvsIdx = idx;
      tvsTabs.forEach((t) => t.classList.toggle('is-active', t === tab));
      tvsItems.forEach((li) => {
        const hide = cat !== 'all' && li.dataset.tvsCat !== cat;
        li.classList.toggle('is-dim-item', hide);
        if (!hide) replaySlide(li, dir);
      });
    });
  });

  /* ---------- 12. Slide-Over Case Study Inspector Drawer ---------- */
  const projects = [
    {
      id: 'ank',
      num: '01',
      kicker: 'FLAGSHIP SHIPPED PRODUCT · 2026',
      title: 'Ank — Privacy-First AI Personal Finance',
      lead: 'Expense intelligence for Indian bank, credit-card, and UPI PDF statements — zero bank logins, zero OTPs, zero SMS access.',
      tags: ['Live Early Access', 'Consumer Fintech', 'Co-Builder, Product & UX'],
      kpis: [
        { val: '0 → 1', label: 'Shipped across Web & Mobile' },
        { val: 'Zero', label: 'Bank logins, OTPs, or SMS' },
        { val: 'HITL', label: 'Manual overrides always win' }
      ],
      overview: [
        'Owned problem framing, end-to-end user journeys, and product prototyping from concept to live Early Access launch at useank.in.',
        'Removed non-essential demographic onboarding fields so first-time users move from PDF upload to clear spend insights in seconds.',
        'Engineering and AI implementation handled by my co-builder; I led product definition, UX architecture, real-statement QA, and fix prioritisation.'
      ],
      decisions: [
        'Trust Hierarchy Rule: User edits and payee defaults permanently outrank AI categorization so re-uploads never silently undo corrections.',
        'Review Queue Pattern: Routed low-confidence merchant strings into a lightweight global Review Queue instead of showing misleading totals.',
        'True Spend vs. Wealth: Separated SIPs & investments from consumption spend and auto-linked credit-card settlements to eliminate double-counting.'
      ],
      previewType: 'mixed',
      previews: [
        { label: '▶ Launch Demo Video', video: 'assets/video/ank-launch-demo.mp4' },
        { label: 'Live App UI', img: 'assets/images/ank-deck-cover.png' },
        { label: 'System Architecture', img: 'assets/images/ank-architecture.png?v=9' }
      ],
      links: [
        { label: 'Try Live Demo (useank.in) ↗', href: 'https://useank.in', primary: true },
        { label: 'Launch Deck (PDF) ↗', href: 'assets/pdfs/Ank_Web_App_Deck.pdf' }
      ]
    },
    {
      id: 'pronto',
      num: '02',
      kicker: 'HELLO PM · ASSIGNMENT 01',
      title: 'Pronto — Peak-Hour Reliability & Forecasting',
      lead: 'A 3-PRD reliability architecture turning a backup home-help app into a dependable peak-hour habit.',
      tags: ['Marketplace', '3-PRD System', 'Live Demos'],
      kpis: [
        { val: '3 PRDs', label: 'Demand, Supply & Forecast Brain' },
        { val: '≥95%', label: 'Fulfilment kill-switch guardrail' },
        { val: '2 Flows', label: 'Demand & Worker clickable demos' }
      ],
      overview: [
        'Primary research revealed most home-help customers kept the app only as a backup because peak-hour slots frequently got cancelled.',
        'Architected a unified 3-part product system spanning Customer Demand Reliability, Worker Peak-Supply Commitment, and a Zone × Hour Forecasting Brain.',
        'Built two working clickable demos — test both right inside the Live Preview tab.'
      ],
      decisions: [
        'Honest Slot Gating over Apology Coupons: Refuse unbacked peak promises upfront and trigger automatic make-good + ≥95% reliability kill-switch when fulfilment dips.',
        'Bonus-Only Forfeit on Supply: Pre-committed worker shifts incentivised through reliability bonuses rather than punitive base-pay deductions.',
        'Phased Forecasting Rollout: Shadow-mode V0 deterministic zone × hour rules before graduating to V1 ML forecasting.'
      ],
      previewType: 'iframes',
      previews: [
        { label: 'Demand Live Demo', src: 'demos/pronto/demand-flow.html' },
        { label: 'Worker Live Demo', src: 'demos/pronto/worker-flow.html' },
        { label: 'Reliability Loop Diagram', img: 'assets/images/pronto-reliability-loop.png' }
      ],
      links: [
        { label: 'Demand Demo Full Screen ↗', href: 'demos/pronto/demand-flow.html', primary: true },
        { label: 'Worker Demo Full Screen ↗', href: 'demos/pronto/worker-flow.html' },
        { label: 'Video Walkthrough ↗', href: 'https://share.descript.com/view/WXIrS6KkxYi' },
        { label: 'PRD 1: Demand ↓', href: 'assets/pdfs/Pronto-PRD1-User-Demand.docx', download: true },
        { label: 'PRD 2: Supply ↓', href: 'assets/pdfs/Pronto-PRD2-Worker-Supply.docx', download: true },
        { label: 'PRD 3: Forecast ↓', href: 'assets/pdfs/Pronto-PRD3-Forecasting-Brain.docx', download: true },
        { label: 'Research PDF ↗', href: 'assets/pdfs/Pronto-Phase1.pdf' }
      ]
    },
    {
      id: 'dazzl',
      num: '03',
      kicker: 'HELLO PM · ASSIGNMENT 02',
      title: 'Dazzl — AI Beauty Passport & Skill Loop',
      lead: 'Confidence-gated LLM preference extraction and stylist feedback architecture grounded in 214 audited customer reviews.',
      tags: ['Applied AI', 'LLM Guardrails', '60-Day Pilot'],
      kpis: [
        { val: '214', label: 'Public reviews across 5 platforms' },
        { val: '≥0.85', label: 'Confidence + verbatim quote gate' },
        { val: '<92%', label: 'Auto-freeze precision guardrail' }
      ],
      overview: [
        'Audited 214 public reviews across 5 platforms (52 quality complaints) and discovered ~3 in 4 failures stemmed from execution gaps rather than missing notes.',
        'Designed a structured Beauty Passport capturing client sensitivities and preferences cleanly before each appointment.',
        'Shipped a clickable demo alongside a complete PRD, prompt spec, and 60-day controlled rollout plan.'
      ],
      decisions: [
        'Two-Call Structured Extraction: Separates raw preference extraction from safety classification with verbatim source quotes for every high-risk trait.',
        'Confirmation Queue Fallback: Any extraction below 0.85 confidence routes to quick human confirmation rather than silently reaching stylists.',
        'Auto-Freeze Pilot Guardrail: Built an automatic <92% precision freeze trigger into the 60-day rollout.'
      ],
      previewType: 'images',
      previews: [
        { label: 'Dazzl Pitch Cover', src: 'assets/images/dazzl-cover.png' }
      ],
      links: [
        { label: 'Try Live Demo ↗', href: 'https://dazzl-fv1.netlify.app', primary: true },
        { label: 'Full PRD (PDF) ↗', href: 'assets/pdfs/Dazzl-PRD.pdf' },
        { label: 'Pitch Deck (PDF) ↗', href: 'assets/pdfs/Dazzl-Deck.pdf' },
        { label: 'Video Walkthrough ↗', href: 'https://share.descript.com/view/wwBH4EzlPx1' }
      ]
    },
    {
      id: 'snabbit',
      num: '04',
      kicker: 'HELLO PM · TECH COHORT 19',
      title: 'Schedule Pro for Snabbit',
      lead: 'Advance-booking and fulfilment-resilience flow for on-demand home services with backup capacity matching.',
      tags: ['Marketplace', 'Tech Architecture', 'Live Demo'],
      kpis: [
        { val: '2-Tier', label: 'Primary + backup worker matching' },
        { val: 'Real-Time', label: 'Proactive delay-approval flow' },
        { val: 'Auto', label: 'Refund / re-slot recovery paths' }
      ],
      overview: [
        'Built during HelloPM Tech for PMs Cohort 19: solved advance scheduling reliability for hyperlocal home services.',
        'Mapped end-to-end API/state transitions across booking creation, worker assignment, delay detection, and automated recovery.',
        'Paired the system architecture deck with a live mobile demo.'
      ],
      decisions: [
        'Primary + Shadow Backup Pairing: Reserve fallback capacity on advance slots before promising guaranteed arrival windows.',
        'Proactive Delay Consent: Trigger one-tap delay approval or instant re-slot/refund before a silent no-show occurs.'
      ],
      previewType: 'images',
      previews: [
        { label: 'Mobile Demo Screen', src: 'assets/images/snabbit-preview.jpg' }
      ],
      links: [
        { label: 'Try Live Demo ↗', href: 'https://snabbit-pro-vandana-demo.ajayd94.chatgpt.site', primary: true },
        { label: 'Final Deck (PDF) ↗', href: 'assets/pdfs/Snabbit-SchedulePro-Deck.pdf' }
      ]
    },
    {
      id: 'seller-lens',
      num: '05',
      kicker: 'HELLO PM · ASSIGNMENT 05',
      title: 'Seller Lens — E-Commerce Profit Diagnostics',
      lead: 'Decision-first analytics workflow built on a 90-day cohort (18 SKU variants, 4,000 orders) anchored on realised contribution profit.',
      tags: ['Analytics', 'Metric Tree', 'Working Web App'],
      kpis: [
        { val: '90d', label: 'Synthetic diagnostic dataset' },
        { val: '4,000', label: 'Orders across 18 SKU variants' },
        { val: '30d', label: 'Return-adjusted profit window' }
      ],
      overview: [
        'Built an end-to-end diagnostic dashboard helping e-commerce sellers isolate visibility, conversion, Buy Box, and stock availability bottlenecks.',
        'Anchored the metric tree on realised contribution profit and monthly retained delivered units (30-day return window) instead of vanity gross revenue.',
        'Run the live Seller Lens web app directly inside the Live Preview tab.'
      ],
      decisions: [
        'Return-Adjusted North Star: Prevented high-return SKUs from looking profitable by folding 30-day returns into contribution margin.',
        'Epistemic Guardrail: Avoided false causal claims on incomplete observational signals, surfacing bounded next diagnostic checks instead.'
      ],
      previewType: 'iframes',
      previews: [
        { label: 'Seller Lens Live App', src: 'demos/seller-lens/index.html' },
        { label: 'North Star Brief', img: 'assets/images/seller-lens-cover.png' }
      ],
      links: [
        { label: 'Try Live Demo Full Screen ↗', href: 'demos/seller-lens/index.html', primary: true },
        { label: 'Brief (PDF) ↗', href: 'assets/pdfs/Seller-Lens-Brief.pdf' }
      ]
    },
    {
      id: 'fundbridge',
      num: '06',
      kicker: 'HELLO PM · ASSIGNMENT 03',
      title: 'FundBridge — Public Startup Funding RAG',
      lead: 'Offline RAG and citation-grounding prototype indexing 50 public Indian startup funding schemes with deterministic eligibility filters.',
      tags: ['Applied AI', 'Offline RAG', 'Eval Rigor'],
      kpis: [
        { val: '86.7%', label: 'Offline recall@5 (+6.7 pp vs lexical)' },
        { val: '20 / 20', label: 'Offline citation-ID checks passed' },
        { val: '50', label: 'Public schemes indexed' }
      ],
      overview: [
        'Indexed 50 public Indian startup funding programmes (15 with deep official-source evidence) to cut through fragmented government grant eligibility.',
        'Combined deterministic eligibility filters with hybrid retrieval so founders only see schemes they can actually qualify for.',
        'Documented full offline retrieval benchmarks and citation-ID verification checks transparently.'
      ],
      decisions: [
        'Deterministic Filter Before Retrieval: Applied hard eligibility rules before semantic ranking to eliminate ineligible hallucinations.',
        'Honest Scope Boundary: Evaluated strictly as an offline retrieval and citation-grounding prototype (human-judged live answer accuracy remains untested).'
      ],
      previewType: 'images',
      previews: [
        { label: 'Eval & Proof Document', src: 'assets/images/fundbridge-cover.png' }
      ],
      links: [
        { label: 'Full PRD (PDF) ↗', href: 'assets/pdfs/FundBridge-PRD.pdf', primary: true },
        { label: 'Eval & Proof (PDF) ↗', href: 'assets/pdfs/FundBridge-Proof.pdf' },
        { label: 'Video Walkthrough ↗', href: 'https://share.descript.com/view/7FD7O0J2RVs' }
      ]
    },
    {
      id: 'greatpm',
      num: '07',
      kicker: 'ORIGIN BUILD · HELLO PM A4',
      title: 'GreatPM — Where My AI PM Journey Started',
      lead: 'My earliest hands-on build exploring AI-assisted product discovery workflows and structured user interviews.',
      tags: ['Origin Build', 'Discovery Workflows', 'HelloPM'],
      kpis: [
        { val: 'Step 01', label: 'Starting point of AI PM journey' },
        { val: '1st Build', label: 'Discovery-to-artifact workflow' },
        { val: '→ Ank', label: 'Led to shipping live 0-to-1 app' }
      ],
      overview: [
        'GreatPM was my first experiment in using AI to turn messy user interview notes into structured product insights and artifacts.',
        'Kept intentionally at the close of this portfolio to show real builder progression — from early experiments to shipping Ank live across mobile and web.'
      ],
      decisions: [
        'Show the Full Arc: Keeping GreatPM anchors how my product craft evolved across structured PRDs, eval guardrails, and a live shipped product.'
      ],
      previewType: 'links_only',
      links: [
        { label: 'Launch Deck (PDF) ↗', href: 'assets/pdfs/GreatPM-Launch.pdf', primary: true },
        { label: 'Assignment Submission (PDF) ↗', href: 'assets/pdfs/GreatPM-Submission.pdf' },
        { label: 'Loom Walkthrough ↗', href: 'https://www.loom.com/share/ab6a3f5a31794937b204e58fc075653c' }
      ]
    }
  ];

  const drawerRoot = document.getElementById('drawer-root');
  const drawerContent = document.getElementById('drawer-content');
  const drawerCounter = document.getElementById('drawer-counter');
  const drawerPrev = document.getElementById('drawer-prev');
  const drawerNext = document.getElementById('drawer-next');
  let activeProjIdx = 0;
  let activeDrawerTab = 'overview';
  let activeSubIdx = 0;

  function renderDrawer() {
    const p = projects[activeProjIdx];
    if (!p || !drawerContent) return;
    if (drawerCounter) drawerCounter.textContent = `${p.num} / 0${projects.length}`;

    const hasPreview = p.previewType === 'iframes' || p.previewType === 'images' || p.previewType === 'mixed';
    if (!hasPreview && activeDrawerTab === 'preview') activeDrawerTab = 'overview';

    const tagsHtml = p.tags.map((t) => `<span class="drawer-tag">${t}</span>`).join('');
    const kpisHtml = p.kpis.map((k) => `<div class="drawer-kpi"><strong>${k.val}</strong><span>${k.label}</span></div>`).join('');

    let bodyHtml = '';
    if (activeDrawerTab === 'overview') {
      bodyHtml = `<ul class="drawer-list">${p.overview.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    } else if (activeDrawerTab === 'decisions') {
      bodyHtml = `<ul class="drawer-list">${p.decisions.map((x) => `<li>${x}</li>`).join('')}</ul>`;
    } else if (activeDrawerTab === 'preview') {
      const items = p.previews || [];
      if (activeSubIdx >= items.length) activeSubIdx = 0;
      const cur = items[activeSubIdx];
      const subHtml = items.length > 1
        ? `<div class="drawer-sub-switch">${items
            .map((it, i) => `<button type="button" class="pill-btn ${i === activeSubIdx ? 'pill-light' : 'pill-outline-dark'}" data-sub-idx="${i}">${it.label}</button>`)
            .join('')}</div>`
        : '';
      if (cur?.video) {
        bodyHtml = `${subHtml}<div class="drawer-video-wrap"><video id="drawer-demo-video" src="${cur.video}" controls playsinline preload="auto"></video></div>`;
      } else if (cur?.img) {
        bodyHtml = `${subHtml}<div class="drawer-img-wrap"><img src="${cur.img}" alt="${cur.label}" /></div>`;
      } else if (p.previewType === 'iframes' && cur?.src) {
        bodyHtml = `${subHtml}<iframe class="drawer-demo-frame" src="${cur.src}" title="${cur.label}"></iframe>`;
      } else if (p.previewType === 'images' && cur?.src) {
        bodyHtml = `${subHtml}<div class="drawer-img-wrap"><img src="${cur.src}" alt="${cur.label}" /></div>`;
      }
    }

    const linksHtml = p.links
      .map(
        (l) =>
          `<a class="pill-btn ${l.primary ? 'pill-wine' : 'pill-outline-dark'}" href="${l.href}" ${l.download ? 'download' : 'target="_blank" rel="noopener"'}>${l.label}</a>`
      )
      .join('');

    drawerContent.innerHTML = `
      <span class="mono-micro mono-sand">${p.kicker}</span>
      <h2 class="drawer-title">${p.title}</h2>
      <p class="drawer-lead">${p.lead}</p>
      <div class="drawer-tags">${tagsHtml}</div>
      <div class="drawer-kpi-row">${kpisHtml}</div>
      <div class="drawer-tabs" role="tablist">
        <button type="button" class="drawer-tab${activeDrawerTab === 'overview' ? ' is-active' : ''}" data-dtab="overview">Overview &amp; Role</button>
        <button type="button" class="drawer-tab${activeDrawerTab === 'decisions' ? ' is-active' : ''}" data-dtab="decisions">PM Decisions &amp; Guardrails</button>
        ${hasPreview ? `<button type="button" class="drawer-tab${activeDrawerTab === 'preview' ? ' is-active' : ''}" data-dtab="preview">Live Preview</button>` : ''}
      </div>
      <div>${bodyHtml}</div>
      <span class="mono-micro mono-berry" style="margin-top:24px;">ARTIFACTS &amp; LINKS</span>
      <div class="drawer-links">${linksHtml}</div>
    `;

    drawerContent.querySelectorAll('[data-dtab]').forEach((b) => {
      b.addEventListener('click', () => {
        activeDrawerTab = b.dataset.dtab;
        activeSubIdx = 0;
        renderDrawer();
      });
    });

    drawerContent.querySelectorAll('[data-sub-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        activeSubIdx = Number(b.dataset.subIdx);
        renderDrawer();
      });
    });

    const dVid = drawerContent.querySelector('#drawer-demo-video');
    if (dVid) {
      dVid.muted = false;
      dVid.volume = 1.0;
    }
  }

  function openProjectDrawer(id, tab = 'overview') {
    const idx = projects.findIndex((p) => p.id === id);
    if (idx === -1) return;
    if (ankDemoVideo && !ankDemoVideo.paused) ankDemoVideo.pause();
    activeProjIdx = idx;
    activeDrawerTab = tab;
    activeSubIdx = 0;
    renderDrawer();
    drawerRoot?.classList.add('is-open');
    drawerRoot?.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  }

  function closeDrawer() {
    drawerContent?.querySelectorAll('video').forEach((v) => { if (!v.paused) v.pause(); });
    drawerRoot?.classList.remove('is-open');
    drawerRoot?.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  }

  drawerPrev?.addEventListener('click', () => {
    activeProjIdx = (activeProjIdx - 1 + projects.length) % projects.length;
    activeDrawerTab = 'overview';
    renderDrawer();
  });

  drawerNext?.addEventListener('click', () => {
    activeProjIdx = (activeProjIdx + 1) % projects.length;
    activeDrawerTab = 'overview';
    renderDrawer();
  });

  document.querySelectorAll('[data-drawer-close]').forEach((el) => el.addEventListener('click', closeDrawer));
  document.querySelectorAll('[data-open-project]').forEach((el) => {
    el.addEventListener('click', () => openProjectDrawer(el.dataset.openProject, el.dataset.openTab || 'overview'));
  });

  /* ---------- 13. Command Palette (⌘K) ---------- */
  const cmdItems = [
    { title: 'Download Resume PDF', sub: '1-page ATS resume — Digital Lending & Applied AI', tag: 'PDF', type: 'url', href: 'assets/pdfs/Vandana_Ajay_Dubey_PM_Resume.pdf' },
    { title: 'Inspect Ank (useank.in)', sub: 'Flagship 0-to-1 AI personal finance product', tag: 'CASE', type: 'drawer', id: 'ank' },
    { title: 'Try Pronto Live Demo', sub: 'Demand & Worker flows inside the live preview drawer', tag: 'DEMO', type: 'drawer', id: 'pronto', tab: 'preview' },
    { title: 'Inspect Dazzl — AI Beauty Passport', sub: '214-review audit, LLM guardrails & 60-day pilot', tag: 'CASE', type: 'drawer', id: 'dazzl' },
    { title: 'Inspect Schedule Pro for Snabbit', sub: 'Advance booking & backup fulfilment architecture', tag: 'CASE', type: 'drawer', id: 'snabbit' },
    { title: 'Try Seller Lens Live Demo', sub: '90-day e-commerce profit & return diagnostics', tag: 'DEMO', type: 'drawer', id: 'seller-lens', tab: 'preview' },
    { title: 'Inspect FundBridge — Offline RAG', sub: '86.7% recall@5 & 20/20 offline citation checks', tag: 'CASE', type: 'drawer', id: 'fundbridge' },
    { title: 'Inspect GreatPM — Origin Build', sub: 'Where Vandana’s AI PM journey started', tag: 'ORIGIN', type: 'drawer', id: 'greatpm' },
    { title: 'Switch to 60s Brief', sub: 'Jump straight to executive recruiter summary', tag: 'MODE', type: 'depth', depth: 'brief' },
    { title: 'Switch to Full Portfolio', sub: 'Complete PM trade-offs, guardrails & artifacts', tag: 'MODE', type: 'depth', depth: 'full' }
  ];

  const cmdModal = document.getElementById('cmd-modal');
  const cmdInput = document.getElementById('cmd-input');
  const cmdList = document.getElementById('cmd-list');
  const cmdOpenBtn = document.getElementById('cmd-open');
  let cmdSelected = 0;
  let cmdFiltered = [...cmdItems];

  function renderCmdList() {
    if (!cmdList) return;
    if (!cmdFiltered.length) {
      cmdList.innerHTML = `<div style="padding:18px;text-align:center;color:var(--muted-light);font-size:0.85rem;">No matches found.</div>`;
      return;
    }
    cmdList.innerHTML = cmdFiltered
      .map(
        (item, idx) => `
        <button type="button" class="cmd-item${idx === cmdSelected ? ' is-selected' : ''}" data-cmd-idx="${idx}" role="option">
          <div>
            <strong>${item.title}</strong>
            <small>${item.sub}</small>
          </div>
          <span class="cmd-item-tag">${item.tag}</span>
        </button>
      `
      )
      .join('');
    cmdList.querySelectorAll('.cmd-item').forEach((btn) => btn.addEventListener('click', () => execCmd(Number(btn.dataset.cmdIdx))));
  }

  function execCmd(idx) {
    const item = cmdFiltered[idx];
    if (!item) return;
    closeCmd();
    if (item.type === 'drawer') openProjectDrawer(item.id, item.tab || 'overview');
    else if (item.type === 'url') window.open(item.href, '_blank', 'noopener,noreferrer');
    else if (item.type === 'depth') setDepth(item.depth, true);
  }

  function openCmd() {
    if (!cmdModal) return;
    cmdModal.classList.add('is-open');
    cmdModal.setAttribute('aria-hidden', 'false');
    if (cmdInput) {
      cmdInput.value = '';
      cmdFiltered = [...cmdItems];
      cmdSelected = 0;
      renderCmdList();
      setTimeout(() => cmdInput.focus(), 30);
    }
  }

  function closeCmd() {
    cmdModal?.classList.remove('is-open');
    cmdModal?.setAttribute('aria-hidden', 'true');
  }

  cmdOpenBtn?.addEventListener('click', openCmd);
  document.querySelectorAll('[data-cmd-close]').forEach((el) => el.addEventListener('click', closeCmd));
  cmdInput?.addEventListener('input', () => {
    const q = cmdInput.value.trim().toLowerCase();
    cmdFiltered = cmdItems.filter((i) => i.title.toLowerCase().includes(q) || i.sub.toLowerCase().includes(q) || i.tag.toLowerCase().includes(q));
    cmdSelected = 0;
    renderCmdList();
  });

  /* ---------- 14. Let's Talk Contact Modal + 1-Click Copy ---------- */
  const contactModal = document.getElementById('contact-modal');

  function openContact() {
    closeMenu();
    contactModal?.classList.add('is-open');
    contactModal?.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
  }

  function closeContact() {
    contactModal?.classList.remove('is-open');
    contactModal?.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
  }

  document.querySelectorAll('[data-open-contact]').forEach((el) => el.addEventListener('click', openContact));
  document.querySelectorAll('[data-contact-close]').forEach((el) => el.addEventListener('click', closeContact));

  document.querySelectorAll('[data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const val = btn.dataset.copyText;
      try {
        await navigator.clipboard.writeText(val);
      } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = val;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      const prev = btn.textContent;
      btn.textContent = 'Copied ✓';
      showToast(`Copied ${val}`);
      setTimeout(() => { btn.textContent = prev; }, 1800);
    });
  });

  /* ---------- 15. 3D Card Tilt, Magnetic CTAs & KPI Roll-Up (Clean Native Cursor!) ---------- */
  if (!prefersReduced) {
    // B. 3D Perspective Tilt + Specular Glare on Featured Work Cards
    document.querySelectorAll('.tilt-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const rx = ((y / rect.height) - 0.5) * -5;
        const ry = ((x / rect.width) - 0.5) * 6;
        card.style.setProperty('--gx', `${x.toFixed(0)}px`);
        card.style.setProperty('--gy', `${y.toFixed(0)}px`);
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });

    // C. Magnetic Pull on Primary Pills
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.2;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });

    // D. Animated KPI Number Roll-Ups
    function animateCount(el) {
      if (el.dataset.counted === '1') return;
      el.dataset.counted = '1';
      const to = parseFloat(el.dataset.countTo || '0');
      const dec = Number(el.dataset.countDecimals || 0);
      const prefix = el.dataset.countPrefix || '';
      const start = performance.now();
      const dur = 950;
      function tick(now) {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        const cur = (to * eased).toFixed(dec);
        el.textContent = `${prefix}${cur}`;
        if (t < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
    setTimeout(() => {
      document.querySelectorAll('[data-count-to]').forEach(animateCount);
    }, 620);

    // E. Tactile Cursor Spotlight + Gamified Raining PM Skills Catch Game in Hero Masthead
    const heroMasthead = document.getElementById('hero-masthead');
    const burstLayer = document.getElementById('hero-burst-layer');
    const catchHud = document.getElementById('pm-catch-hud');
    const catchDots = [...document.querySelectorAll('#catch-dots i')];
    const catchStatus = document.getElementById('catch-status');
    const catchReset = document.getElementById('catch-reset');
    const rainPills = [...document.querySelectorAll('.rain-pill')];
    const burstColors = ['#B8425E', '#3A6D67', '#D99B66', '#F7BFC9', '#7A3B74', '#9ED9CE'];
    const rainToneClasses = ['rp-blush', 'rp-mint', 'rp-cream', 'rp-lilac'];
    const pmSkillDeck = [
      { skill: '0→1 Launch', quip: 'Inception to ~₹6 Cr/mo ✓' },
      { skill: 'Funnel Math', quip: 'Fix leaks before buying leads ✓' },
      { skill: 'HITL AI', quip: 'Manual edits always outrank AI ✓' },
      { skill: 'Guardrails', quip: 'Kill-switches before code ✓' },
      { skill: 'Prompt Evals', quip: 'Benchmarks over vibes ✓' },
      { skill: 'RAG Citations', quip: '20/20 grounded evidence checks ✓' },
      { skill: 'Cohort Lift', quip: '+4.6 pp on flat lead volume ✓' },
      { skill: 'PRDs', quip: 'Sharp specs, zero fluff ✓' },
      { skill: 'User Flows', quip: 'Every screen earns its keep ✓' },
      { skill: 'Discovery', quip: 'Listen first, ship second ✓' },
      { skill: 'SQL', quip: 'Query first, debate second ✓' },
      { skill: 'Kill-Switch', quip: 'Auto-freeze if accuracy dips ✓' },
      { skill: 'Confidence Gates', quip: '≥0.85 verbatim quote lock ✓' },
      { skill: 'Prototyping', quip: 'Clickable proof over slideware ✓' },
      { skill: 'Trust UX', quip: 'Zero logins, zero OTPs ✓' },
      { skill: 'A/B Pilots', quip: 'Validate on prime cohorts first ✓' },
      { skill: 'Retention Loops', quip: 'Earned habits beat coupons ✓' },
      { skill: 'Edge-Case QA', quip: 'Tested on real messy PDFs ✓' },
      { skill: 'Backlog Cuts', quip: 'Saying no ships faster ✓' },
      { skill: 'North Star', quip: 'Realised profit over vanity GMV ✓' },
      { skill: 'Unit Economics', quip: '30-day return-adjusted margin ✓' },
      { skill: 'Friction Audit', quip: 'Cut dead fields, lift activation ✓' },
      { skill: 'Activation', quip: 'Seconds to first real insight ✓' },
      { skill: 'Onboarding', quip: 'Drop a PDF, skip the survey ✓' },
      { skill: 'Lending Funnels', quip: 'Leads → Disbursal cohort rigor ✓' },
      { skill: 'Credit Flows', quip: 'Aligned with NBFC credit rules ✓' },
      { skill: 'Voice IVR', quip: '2.1× post-rollout growth ✓' },
      { skill: 'Fallback UX', quip: 'Backup supply before failure ✓' },
      { skill: 'Context Windows', quip: 'Right chunks, zero noise ✓' },
      { skill: 'Hallucination QA', quip: 'Never guess with user money ✓' },
      { skill: 'Human Override', quip: 'Review Queue for low confidence ✓' },
      { skill: 'Model Evals', quip: '86.7% recall@5 offline tested ✓' },
      { skill: 'Zero-to-One', quip: 'From blank doc to live users ✓' },
      { skill: 'Churn Diagnostics', quip: 'Root causes, not band-aids ✓' },
      { skill: 'PMF Signals', quip: 'Organic pull over paid push ✓' },
      { skill: 'Sprint Scope', quip: 'Ship weekly, learn daily ✓' }
    ];
    let deckCursor = 12;
    const caughtSkills = new Set();

    // Rotate in fresh non-repeating PM & AI terms every time a drifting word loops back to the top!
    rainPills.forEach((pill, pIdx) => {
      pill.addEventListener('animationiteration', () => {
        if (pill.classList.contains('is-caught')) return;
        const activeOnScreen = new Set(rainPills.map((p) => p.dataset.skill));
        let item = pmSkillDeck[deckCursor % pmSkillDeck.length];
        for (let tries = 0; tries < pmSkillDeck.length; tries++) {
          const cand = pmSkillDeck[(deckCursor + tries) % pmSkillDeck.length];
          if (!activeOnScreen.has(cand.skill)) {
            item = cand;
            deckCursor = (deckCursor + tries + 1) % pmSkillDeck.length;
            break;
          }
        }
        pill.dataset.skill = item.skill;
        pill.dataset.quip = item.quip;
        pill.dataset.origLabel = item.skill;
        pill.textContent = item.skill;
        rainToneClasses.forEach((c) => pill.classList.remove(c));
        pill.classList.add(rainToneClasses[(deckCursor + pIdx) % rainToneClasses.length]);
      });
    });

    function spawnBurst(x, y, count = 10) {
      if (!burstLayer) return;
      for (let i = 0; i < count; i++) {
        const dot = document.createElement('span');
        dot.className = 'burst-dot';
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const dist = 30 + Math.random() * 58;
        dot.style.left = `${x}px`;
        dot.style.top = `${y}px`;
        dot.style.background = burstColors[i % burstColors.length];
        dot.style.setProperty('--bx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
        dot.style.setProperty('--by', `${(Math.sin(angle) * dist).toFixed(1)}px`);
        burstLayer.appendChild(dot);
        setTimeout(() => dot.remove(), 720);
      }
    }

    function updateCatchHud(skill, quip) {
      const n = Math.min(5, caughtSkills.size);
      catchDots.forEach((d, idx) => d.classList.toggle('is-lit', idx < n));
      if (catchHud) {
        catchHud.classList.remove('is-ping');
        void catchHud.offsetWidth;
        catchHud.classList.add('is-ping');
        setTimeout(() => catchHud.classList.remove('is-ping'), 360);
      }
      if (n >= 5) {
        catchHud?.classList.add('is-complete');
        if (catchStatus) catchStatus.textContent = '✦ 5/5 · 0→1 PM SPRINT SHIPPED!';
        if (catchReset) catchReset.hidden = false;
        triggerMastheadWave();
        playChime();
        if (heroMasthead) {
          const r = heroMasthead.getBoundingClientRect();
          spawnBurst(r.width * 0.25, r.height * 0.4, 14);
          spawnBurst(r.width * 0.5, r.height * 0.3, 16);
          spawnBurst(r.width * 0.75, r.height * 0.4, 14);
        }
      } else if (catchStatus) {
        catchStatus.textContent = `${n}/5 · ${skill}: ${quip}`;
      }
    }

    rainPills.forEach((pill) => {
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!heroMasthead) return;
        const hr = heroMasthead.getBoundingClientRect();
        const pr = pill.getBoundingClientRect();
        const cx = pr.left - hr.left + pr.width / 2;
        const cy = pr.top - hr.top + pr.height / 2;
        spawnBurst(cx, cy, 10);
        playTone(580 + caughtSkills.size * 70, 0.16, 'triangle', 0.22);

        const skill = pill.dataset.skill || pill.textContent.trim();
        const quip = pill.dataset.quip || 'Shipped ✓';
        const origText = pill.dataset.origLabel || pill.textContent;
        pill.dataset.origLabel = origText;
        pill.classList.add('is-caught');
        pill.textContent = '✓ Caught!';
        setTimeout(() => {
          pill.classList.remove('is-caught');
          pill.textContent = origText;
        }, 720);

        if (caughtSkills.size < 5) {
          caughtSkills.add(skill);
          updateCatchHud(skill, quip);
        } else if (catchStatus) {
          catchStatus.textContent = `✦ ${skill}: ${quip}`;
        }
      });
    });

    catchReset?.addEventListener('click', (e) => {
      e.stopPropagation();
      caughtSkills.clear();
      catchDots.forEach((d) => d.classList.remove('is-lit'));
      catchHud?.classList.remove('is-complete');
      if (catchReset) catchReset.hidden = true;
      if (catchStatus) catchStatus.textContent = 'Catch 5 falling PM skills to ship a sprint';
      triggerMastheadWave();
    });

    if (heroMasthead) {
      heroMasthead.addEventListener('pointermove', (e) => {
        const rect = heroMasthead.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        heroMasthead.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(0)}px`);
        heroMasthead.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(0)}px`);
        heroMasthead.style.transform = `perspective(1100px) rotateX(${(-ny * 3.5).toFixed(2)}deg) rotateY(${(nx * 4.5).toFixed(2)}deg)`;
      });
      heroMasthead.addEventListener('pointerleave', () => {
        heroMasthead.style.transform = '';
      });
      heroMasthead.addEventListener('click', (e) => {
        if (!e.target.closest('a, button')) triggerMastheadWave();
      });
    }

    document.querySelectorAll('.pm-stage, .dark-studio-panel, .closing-stage').forEach((panel) => {
      panel.addEventListener('pointermove', (e) => {
        const rect = panel.getBoundingClientRect();
        panel.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(0)}px`);
        panel.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(0)}px`);
      }, { passive: true });
    });

    // F. Bidirectional Left / Right / Zoom Scroll Choreography (Replays Going Down AND Scrolling Back Up!)
    const directionalSpecs = [
      ['.approach-grid > div:first-child', 'fx-from-left', 0],
      ['.approach-grid > div:last-child', 'fx-from-right', 100],
      ['.ank-header > div:first-child', 'fx-from-left', 0],
      ['.ank-right-controls', 'fx-from-right', 90],
      ['.ank-explorer', 'fx-from-bottom', 60],
      ['#lusion-grid .case-showcase:nth-child(1)', 'fx-from-left', 0],
      ['#lusion-grid .case-showcase:nth-child(2)', 'fx-from-right', 90],
      ['#lusion-grid .case-showcase:nth-child(3)', 'fx-from-left', 0],
      ['#lusion-grid .case-showcase:nth-child(4)', 'fx-from-right', 90],
      ['#lusion-grid .case-showcase:nth-child(5)', 'fx-from-bottom', 40],
      ['.dark-studio-panel', 'fx-from-bottom', 0],
      ['.journey-step[data-journey="0"]', 'fx-from-left', 0],
      ['.journey-step[data-journey="1"]', 'fx-from-bottom', 100],
      ['.journey-step[data-journey="2"]', 'fx-from-right', 190],
      ['.origin-card', 'fx-from-right', 70],
      ['.exp-card-rich', 'fx-from-left', 0],
      ['.cred-card-rich', 'fx-from-right', 110],
      ['.closing-stage', 'fx-zoom-in', 0]
    ];

    const revealTargets = [];
    directionalSpecs.forEach(([sel, cls, delay]) => {
      document.querySelectorAll(sel).forEach((el) => {
        el.classList.add('fx-reveal', cls);
        if (delay) el.style.setProperty('--reveal-delay', `${delay}ms`);
        revealTargets.push(el);
      });
    });

    if ('IntersectionObserver' in window) {
      const revObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-in');
            } else {
              const r = entry.boundingClientRect;
              const vh = window.innerHeight || 900;
              // Reset cleanly ONLY once completely offscreen so it replays smoothly going down OR back up!
              if (r.top >= vh * 0.96 || r.bottom <= 16) {
                entry.target.classList.remove('is-in');
              }
            }
          });
        },
        { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
      );
      revealTargets.forEach((el) => revObs.observe(el));

      // Re-trigger quirky Hero Masthead wave & PM stage cards whenever the user scrolls back up to the top!
      let mastheadLeftOnce = false;
      if (heroMasthead) {
        const mhObs = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting && entry.boundingClientRect.bottom <= 0) {
                mastheadLeftOnce = true;
              } else if (entry.isIntersecting && mastheadLeftOnce) {
                mastheadLeftOnce = false;
                triggerMastheadWave();
              }
            });
          },
          { threshold: 0.25 }
        );
        mhObs.observe(heroMasthead);
      }
    } else {
      revealTargets.forEach((el) => el.classList.add('is-in'));
    }

    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', () => {
        const target = document.querySelector(a.getAttribute('href'));
        target?.querySelectorAll('.fx-reveal').forEach((el) => el.classList.add('is-in'));
        if (target?.classList.contains('fx-reveal')) target.classList.add('is-in');
      });
    });
  }

  /* ---------- 16. Global Keyboard Shortcuts ---------- */
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      cmdModal?.classList.contains('is-open') ? closeCmd() : openCmd();
      return;
    }
    if (contactModal?.classList.contains('is-open')) {
      if (e.key === 'Escape') closeContact();
      return;
    }
    if (lightbox?.classList.contains('is-open')) {
      if (e.key === 'Escape') closeLightbox();
      return;
    }
    if (cmdModal?.classList.contains('is-open')) {
      if (e.key === 'Escape') closeCmd();
      if (e.key === 'ArrowDown' && cmdFiltered.length) { e.preventDefault(); cmdSelected = (cmdSelected + 1) % cmdFiltered.length; renderCmdList(); }
      if (e.key === 'ArrowUp' && cmdFiltered.length) { e.preventDefault(); cmdSelected = (cmdSelected - 1 + cmdFiltered.length) % cmdFiltered.length; renderCmdList(); }
      if (e.key === 'Enter' && cmdFiltered.length) { e.preventDefault(); execCmd(cmdSelected); }
      return;
    }
    if (menuOverlay?.classList.contains('is-open')) {
      if (e.key === 'Escape') closeMenu();
      return;
    }
    if (drawerRoot?.classList.contains('is-open')) {
      if (e.key === 'Escape') closeDrawer();
      if (e.key === 'ArrowRight') { activeProjIdx = (activeProjIdx + 1) % projects.length; activeDrawerTab = 'overview'; renderDrawer(); }
      if (e.key === 'ArrowLeft') { activeProjIdx = (activeProjIdx - 1 + projects.length) % projects.length; activeDrawerTab = 'overview'; renderDrawer(); }
    }
  });
})();
