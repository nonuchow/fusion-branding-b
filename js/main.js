/* Fusion by Zeta — Route B  |  GSAP + ScrollTrigger (+ Lenis for inertia) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = (v, sep) => { v = Math.round(v); return sep ? v.toLocaleString('en-US') : String(v); };

  /* ---------------------------------------------------------------
     2. Accordions (work without GSAP)
  --------------------------------------------------------------- */
  $$('.acc').forEach(list => list.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const open = b.getAttribute('aria-expanded') === 'true';
    $$('button', list).forEach(x => x.setAttribute('aria-expanded', 'false'));
    b.setAttribute('aria-expanded', String(!open));
  }));

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  /* Smooth inertia, wired into ScrollTrigger. Native scroll position is never hijacked. */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const t = $(a.getAttribute('href')); if (!t) return;
    e.preventDefault(); lenis ? lenis.scrollTo(t, { offset: -64 }) : t.scrollIntoView({ behavior: 'smooth' });
  }));

  const vw = () => innerWidth, vh = () => innerHeight;
  const mobile = () => innerWidth < 900;

  /* ---------------------------------------------------------------
     3. Nav — progress hairline, hides on scroll down
  --------------------------------------------------------------- */
  const nav = $('#nav'), bar = $('.nav-progress b');
  let lastY = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: s => {
      gsap.set(bar, { scaleX: s.progress });
      const y = s.scroll();
      nav.classList.toggle('hide', y > lastY && y > 400); nav.classList.toggle('stuck', y > 20);
      lastY = y;
    }
  });

  /* ---------------------------------------------------------------
     4. Hero — one continuous scroll-linked transformation.
        Card rises from the corner, levels out and grows to fill the viewport;
        type separates upward; side plates peel away; programme types light up.
  --------------------------------------------------------------- */
  const A = $('.hc-a'), B = $('.hc-b'), C = $('.hc-c'), copy = $('.hero-copy'), chips = $$('.hero-chips li');
  gsap.set([A, B, C], { xPercent: -50, yPercent: -50 });
  gsap.set(A, { x: () => mobile() ? 0 : vw() * .255, y: () => vh() * (mobile() ? .3 : .04), rotation: -7 });
  gsap.set(B, { x: () => vw() * (mobile() ? .2 : .33), y: () => vh() * (mobile() ? .16 : -.2), rotation: 11 });
  gsap.set(C, { x: () => vw() * (mobile() ? -.2 : .22), y: () => vh() * (mobile() ? .4 : .3), rotation: -13 });

  /* Load: copy fades in (opacity only) and then stays perfectly still until the user scrolls. */
  if (!reduce) {
    gsap.from('.hero-copy > *', { opacity: 0, duration: .8, ease: 'power2.out', stagger: .08 });
    gsap.from('.hero-stage', { opacity: 0, duration: 1.2, ease: 'power2.out', delay: .15 });
  }

  /* Five stages on one scrubbed timeline (duration 1):
     0–.12 initial composition (hold) · .12–.34 text exits · .26–.62 cards reveal and level ·
     .60–.86 hero card expands to full bleed · .86–1 full visual state, then the pin releases (section exit). */
  const cover = () => Math.max(vw() / A.offsetWidth, vh() / A.offsetHeight) * 1.03;
  const heroTl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.hero', start: 'top top', end: () => '+=' + vh() * (mobile() ? 2 : 2.3), pin: '.hero-pin', scrub: .6, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: s => { const i = Math.floor((s.progress - .8) / .2 * 5); chips.forEach((c, k) => c.classList.toggle('on', k === Math.min(4, i))); }
    }
  });
  heroTl
    .to({}, { duration: .12 }, 0)
    .to(copy, { opacity: 0, y: () => -vh() * .1, duration: .2, ease: 'power2.in' }, .12)
    .to('.scroll-cue', { opacity: 0, duration: .08 }, .08)
    .to(A, { x: 0, y: 0, rotation: 0, scale: 1.22, duration: .36, ease: 'power2.inOut' }, .26)
    .to(B, { x: () => -vw() * (mobile() ? .22 : .27), y: () => -vh() * .1, rotation: -8, scale: 1.08, duration: .36, ease: 'power2.inOut' }, .26)
    .to(C, { x: () => vw() * (mobile() ? .22 : .27), y: () => vh() * .12, rotation: 8, scale: 1.08, duration: .36, ease: 'power2.inOut' }, .26)
    .to(A, { scale: cover, duration: .26, ease: 'power2.inOut' }, .6)
    .to([B, C], { opacity: 0, scale: 1.5, duration: .22 }, .6)
    .to(A.querySelectorAll('.chip,.mk,.by'), { opacity: 0, duration: .14 }, .6)
    .to('.hero-chips', { opacity: 1, duration: .08 }, .8);

  /* ---------------------------------------------------------------
     5. Counters
  --------------------------------------------------------------- */
  $$('[data-count]').forEach(el => {
    const to = +el.dataset.count, sep = el.dataset.sep, o = { v: 0 };
    if (!reduce) el.textContent = fmt(0, sep);
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => reduce ? (el.textContent = fmt(to, sep)) : gsap.to(o, { v: to, duration: 2.4, ease: 'power3.out', onUpdate: () => el.textContent = fmt(o.v, sep) })
    });
  });
  gsap.from('.metric', { y: 60, opacity: 0, stagger: .12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.metrics', start: 'top 80%' } });

  /* ---------------------------------------------------------------
     6. Compromise — type that lights up as it is read, then converges
  --------------------------------------------------------------- */
  $$('.reveal-words').forEach(h => {
    const frag = document.createDocumentFragment();
    const walk = (node, em) => node.childNodes.forEach(n => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach(t => {
        if (!t) return; const s = document.createElement(em ? 'em' : 'span');
        if (/^\s+$/.test(t)) { frag.append(document.createTextNode(' ')); return; }
        s.className = 'w'; s.textContent = t; frag.append(s);
      });
      else walk(n, true);
    });
    walk(h, false); h.replaceChildren(frag);
    $$('.w', h).forEach(w => { if (w.tagName === 'EM') w.classList.add('w'); });
    gsap.to($$('.w', h), { opacity: 1, ease: 'none', stagger: .12, scrollTrigger: { trigger: h, start: 'top 82%', end: 'bottom 48%', scrub: true } });
  });
  $$('.gripes li').forEach(li => gsap.to(li, { opacity: 1, ease: 'none', scrollTrigger: { trigger: li, start: 'top 82%', end: 'top 52%', scrub: true } }));

  const meetTl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.meet', start: 'top 80%', end: 'bottom 70%', scrub: .6 } });
  meetTl.from('.meet-line', { y: 80, opacity: 0, duration: .5 })
    .from('.pillar', { x: i => (i - 1) * vw() * .12, y: 60, opacity: 0, duration: .8, stagger: 0 }, .1)
    .from('.pillar', { borderTopColor: 'rgba(255,255,255,0)', duration: .4 }, .3);

  /* ---------------------------------------------------------------
     7. Real Control — pinned capability stage (desktop) / stacked (small)
  --------------------------------------------------------------- */
  gsap.from('.control-head > *', { y: 60, opacity: 0, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.control-head', start: 'top 82%' } });

  const scenes = $$('.scene'), n = scenes.length, idxItems = $$('.rc-index li');
  let netShown = false, lifeTouched = false, lifeAuto = () => {};
  const mm = gsap.matchMedia();
  mm.add('(min-width:1000px) and (min-height:700px)', () => {
    gsap.set(scenes.slice(1), { autoAlpha: 0 });
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '#rc', start: 'top top', end: () => '+=' + vh() * n * .85, pin: true, scrub: .6, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: s => {
          const t = s.progress * n, idx = Math.min(n - 1, Math.floor(t + .32));
          idxItems.forEach((li, k) => li.classList.toggle('on', k === idx));
          if (idx === 1 && !netShown) { netShown = true; drawNet(true); }
          if (idx === 2) lifeAuto(t - 2);
        }
      }
    });
    tl.to({}, { duration: n }, 0).to('.rc-bar i', { scaleY: 1, duration: n }, 0);
    for (let i = 1; i < n; i++) {
      const at = i - .42;
      tl.to(scenes[i - 1], { autoAlpha: 0, y: -70, scale: .965, duration: .34, ease: 'power2.in' }, at)
        .fromTo(scenes[i], { autoAlpha: 0, y: 90, scale: 1.035 }, { autoAlpha: 1, y: 0, scale: 1, duration: .4, ease: 'power2.out' }, at + .12);
    }
    scenes.forEach((sc, i) => {
      const ph = $('.stage-bg', sc), vis = $('.s-vis', sc);
      if (ph) tl.fromTo(ph, { yPercent: 4 }, { yPercent: -4, duration: 1.2 }, Math.max(0, i - .55));
      tl.fromTo(vis, { x: 40 }, { x: -20, duration: 1.1 }, Math.max(0, i - .3));
    });
  });
  mm.add('(max-width:999px),(max-height:699px)', () => {
    scenes.forEach(sc => gsap.from([$('.s-text', sc), $('.s-vis', sc)], { y: 50, opacity: 0, duration: 1, stagger: .15, ease: 'power3.out', scrollTrigger: { trigger: sc, start: 'top 82%' } }));
    requestAnimationFrame(() => drawNet(true));
  });

  /* 7.1 Product Center console */
  (() => {
    const c = $('#console'), steps = $$('.steps li', c), log = $('#changeLog'), btn = $('#submitChange');
    const st = { fee: '$0', rew: 2, lim: 3000 };
    let busy = false, timers = [];
    const setStep = k => steps.forEach((s, i) => s.classList.toggle('on', i <= k));
    const reset = () => { if (!busy) setStep(0); };
    const add = (b, t) => { log.insertAdjacentHTML('afterbegin', `<li><b>${b}</b> ${t}</li>`); if (log.children.length > 4) log.lastElementChild.remove(); if (log.children[1] && /Nothing/.test(log.lastElementChild.textContent)) log.lastElementChild.remove(); };
    c.addEventListener('click', e => {
      const b = e.target.closest('.seg button'); if (!b) return;
      $$('.seg button', c).forEach(x => x.classList.toggle('on', x === b)); st.fee = b.dataset.v; reset();
    });
    c.addEventListener('input', e => {
      const k = e.target.dataset.k; if (!k) return;
      st[k] = +e.target.value; $(`[data-out="${k}"]`, c).textContent = k === 'rew' ? st.rew + '%' : '$' + st.lim.toLocaleString('en-US'); reset();
    });
    btn.addEventListener('click', () => {
      if (busy) return; busy = true; btn.style.opacity = .6; setStep(0);
      add('Configured', `Fee ${st.fee}, rewards ${st.rew}%, limit $${st.lim.toLocaleString('en-US')}`);
      timers = [setTimeout(() => { setStep(1); add('Sign-off', 'Approved by a second reviewer') }, 800),
        setTimeout(() => { setStep(2); add('Live', 'Change recorded in the sponsor bank history'); busy = false; btn.style.opacity = 1; }, 1700)];
    });
  })();

  /* 7.2 Ecosystem network */
  const net = $('#net'), svg = $('.net-lines'), nodes = $$('.node', net), read = $('#netRead');
  let pulses = [], active = 0;
  const NS = 'http://www.w3.org/2000/svg';
  function drawNet(animate) {
    const W = net.clientWidth, H = net.clientHeight; if (!W) return;
    pulses.forEach(p => p.kill()); pulses = [];
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.replaceChildren();
    const P = nodes.map(nd => [nd.style.getPropertyValue('--x') * W / 100, nd.style.getPropertyValue('--y') * H / 100]);
    const mk = (t, a) => { const e = document.createElementNS(NS, t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); svg.append(e); return e; };
    const ring = P.map((p, i) => mk('line', { x1: p[0], y1: p[1], x2: P[(i + 1) % P.length][0], y2: P[(i + 1) % P.length][1], stroke: 'currentColor', 'stroke-opacity': .1, 'stroke-width': 1 }));
    const spokes = P.map((p, i) => mk('line', { x1: W / 2, y1: H / 2, x2: p[0], y2: p[1], stroke: i === active ? '#fc8f6a' : 'currentColor', 'stroke-opacity': i === active ? 1 : .22, 'stroke-width': i === active ? 1.6 : 1 }));
    if (animate && !reduce) {
      [...ring, ...spokes].forEach(l => { const len = l.getTotalLength(); gsap.fromTo(l, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.4, ease: 'power3.out', delay: .1 }); });
      gsap.from(nodes, { opacity: 0, scale: .8, stagger: .08, duration: .7, ease: 'power3.out' });
    }
    if (!reduce) P.forEach((p, i) => {
      const dot = mk('rect', { width: 5, height: 5, fill: '#fe9068', x: -2.5, y: -2.5 });
      pulses.push(gsap.timeline({ repeat: -1, delay: i * .55, repeatDelay: 1.6 })
        .fromTo(dot, { attr: { x: W / 2 - 2.5, y: H / 2 - 2.5 }, opacity: 0 }, { attr: { x: p[0] - 2.5, y: p[1] - 2.5 }, opacity: 1, duration: 1.5, ease: 'power1.inOut' })
        .to(dot, { opacity: 0, duration: .25 }, '-=.25'));
    });
  }
  nodes.forEach((nd, i) => nd.addEventListener('click', () => {
    active = i; nodes.forEach(x => x.classList.toggle('on', x === nd));
    read.innerHTML = `<b>${nd.dataset.n}</b> runs on the same stack, with the same view of the customer.`;
    drawNet(false);
  }));
  let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => drawNet(false), 200); });
  drawNet(false);

  /* 7.3 Lifecycle */
  (() => {
    const L = [['Product console', 'Stand up a new program. Pricing, rewards and limits are configured in Product Center.'],
      ['Issuing console', 'Instant issuance, with pre-integrated partners already connected.'],
      ['Processing console', 'Interceptors run your own logic inside the authorization decision.'],
      ['Collections console', 'A console for every role, from Product to Collections.'],
      ['Engagement console', 'The features customers expect, already built, and ready to customize.']];
    const life = $('#life'), btns = $$('.life-track button', life), ind = $('.life-track i', life), cn = $('#lifeConsole'), tx = $('#lifeText');
    let cur = -1;
    const set = k => {
      if (k === cur) return; cur = k;
      btns.forEach((b, i) => b.classList.toggle('on', i === k));
      gsap.to(ind, { xPercent: 100 * k, duration: .6, ease: 'power3.out' });
      gsap.fromTo([cn, tx], { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .05, ease: 'power3.out' });
      cn.textContent = L[k][0]; tx.textContent = L[k][1];
    };
    set(0);
    btns.forEach((b, i) => b.addEventListener('click', () => { lifeTouched = true; set(i); }));
    lifeAuto = t => { if (!lifeTouched) set(Math.max(0, Math.min(4, Math.floor((t + .12) / .72 * 5)))); };
  })();

  /* 7.4 Phone / white-label */
  (() => {
    const scr = $('#pScreen'), tabs = $$('#pTabs button'), phone = $('#phone'), card = $('.p-card', phone);
    const screens = {
      issue: () => `<div class="p-row"><span><b>Virtual card ready</b><br><small>Issued in seconds</small></span><span class="tog on"></span></div><div class="p-row"><span><b>Physical card</b><br><small>On its way</small></span><small>3 days</small></div><div class="p-cta">Add to wallet</div>`,
      ctrl: () => ['Freeze card|0', 'Online payments|1', 'International|0'].map(r => { const [a, b] = r.split('|'); return `<div class="p-row"><b>${a}</b><span class="tog ${b === '1' ? 'on' : ''}" data-t></span></div>`; }).join(''),
      family: () => `<div class="p-row"><span><b>Member 1</b><br><small>Monthly limit</small></span><b>$200</b></div><div class="p-row"><span><b>Member 2</b><br><small>Monthly limit</small></span><b>$150</b></div><div class="p-cta">Add member</div>`,
      loan: () => `<div class="p-row"><span><b>Purchase</b><br><small>Eligible for conversion</small></span><b>$420.00</b></div><div class="seg" id="mo" style="align-self:flex-start"><button>3 mo</button><button class="on">6 mo</button><button>12 mo</button></div><div class="p-row"><small>Monthly</small><b id="moOut">$70.00</b></div><div class="p-cta">Convert to loan</div>`
    };
    const show = k => {
      scr.innerHTML = screens[k](); gsap.from(scr.children, { y: 14, opacity: 0, stagger: .06, duration: .5, ease: 'power3.out' });
      $$('[data-t]', scr).forEach(t => t.parentNode.addEventListener('click', () => t.classList.toggle('on')));
      const mo = $('#mo', scr); if (mo) mo.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', mo).forEach(x => x.classList.toggle('on', x === b)); $('#moOut').textContent = '$' + (420 / parseInt(b.textContent)).toFixed(2); });
    };
    tabs.forEach(t => t.addEventListener('click', () => { tabs.forEach(x => x.classList.toggle('on', x === t)); show(t.dataset.f); }));
    show('issue');
    $('#swatches').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('#swatches button').forEach(x => x.classList.toggle('on', x === b));
      phone.style.setProperty('--brand', b.dataset.c); card.toggleAttribute('data-light', b.dataset.c === '#fe9068');
    });
  })();

  /* 7.5 API console */
  (() => {
    const code = [
      `<span class="c">// Illustrative sample</span>\n<span class="k">import</span> { FusionApp } <span class="k">from</span> <span class="s">"fusion/app"</span>;\n\nFusionApp.mount(<span class="s">"#app"</span>, {\n  brand: { name: <span class="s">"YourBrand"</span>, color: <span class="s">"#fc8f6a"</span> },\n  features: [<span class="s">"instant-issuance"</span>, <span class="s">"card-controls"</span>]\n});`,
      `<span class="c">// Illustrative sample</span>\n<span class="c">&lt;!-- Embed a ready-made UI in your own screen --&gt;</span>\n&lt;<span class="k">fusion-card-controls</span>\n  card=<span class="s">"crd_123"</span>\n  theme=<span class="s">"yours"</span>&gt;\n&lt;/<span class="k">fusion-card-controls</span>&gt;`,
      `<span class="c">// Illustrative sample: your logic, inside the decision</span>\nfusion.interceptors.<span class="k">authorization</span>(<span class="k">async</span> (txn) =&gt; {\n  <span class="k">if</span> (txn.amount &gt; customer.limit)\n    <span class="k">return</span> decline(<span class="s">"OVER_LIMIT"</span>);\n  <span class="k">return</span> approve();\n});`
    ];
    const pre = $('#apiCode'), seg = $('#apiSeg');
    const show = i => { pre.innerHTML = code[i].split('\n').map(l => `<span class="ln2" style="display:block">${l || '&nbsp;'}</span>`).join(''); gsap.from($$('.ln2', pre), { opacity: 0, x: -10, stagger: .045, duration: .4, ease: 'power2.out' }); };
    seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', seg).forEach(x => x.classList.toggle('on', x === b)); show(+b.dataset.m); });
    show(0);
    const ev = ['card.issued', 'authorization.approved', 'transaction.settled', 'limit.updated', 'card.controls.changed', 'authorization.approved'];
    const feed = $('#feed'); let k = 0;
    const push = () => { const d = new Date(); feed.insertAdjacentHTML('beforeend', `<li><b>${d.toTimeString().slice(0, 8)}</b>${ev[k++ % ev.length]}</li>`); if (feed.children.length > 3) feed.firstElementChild.remove(); };
    push(); push(); setInterval(() => { if (!document.hidden) push(); }, 1700);
  })();

  /* ---------------------------------------------------------------
     8. Banking-grade
  --------------------------------------------------------------- */
  gsap.from('.bank .h-xxl', { y: 90, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.bank-head', start: 'top 80%' } });
  gsap.fromTo('.bank-img img', { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.bank-img', start: 'top bottom', end: 'bottom top', scrub: true } });
  $$('.row').forEach((r, i) => {
    gsap.from($('.big', r), { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: r, start: 'top 92%', end: 'top 52%', scrub: .5 } });
    gsap.from([$('.tag', r), $('p', r)], { opacity: 0, y: 24, duration: .9, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: r, start: 'top 80%' } });
  });
  gsap.from('.certs li', { y: 60, opacity: 0, stagger: .08, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.certs', start: 'top 82%' } });

  /* ---------------------------------------------------------------
     9. Start where you are
  --------------------------------------------------------------- */
  gsap.from('.start-head > *', { y: 60, opacity: 0, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.start-head', start: 'top 82%' } });
  (() => {
    const tabs = $$('#sel button'), rule = $('.sel-rule'), A = $('.sA'), B = $('.sB'), C = $('.sC'), desc = $('#startDesc'), cta = $('#startCta span');
    const S = [
      { d: 'Deliver the experience your customers expect, on your own timeline.', c: 'Launch a new program',
        A: { xPercent: -50, yPercent: -50, scale: 1.18, rotation: -5, opacity: 1, zIndex: 2 }, B: { xPercent: -10, yPercent: -10, scale: .8, rotation: 8, opacity: 0, zIndex: 1 }, C: { xPercent: -50, yPercent: -50, scale: .7, rotation: 0, opacity: 0, zIndex: 0 } },
      { d: 'Launch other financial products here and keep your existing book where it is.', c: 'Add other products to your book',
        A: { xPercent: -88, yPercent: -40, scale: .86, rotation: -7, opacity: 1, zIndex: 2 }, B: { xPercent: -12, yPercent: -62, scale: .86, rotation: 5, opacity: 1, zIndex: 2 }, C: { xPercent: -50, yPercent: -50, scale: .7, rotation: 0, opacity: 0, zIndex: 0 } },
      { d: 'Move at your own speed, build your own experiences, and see your own data.', c: 'Optimize a live program',
        A: { xPercent: -100, yPercent: -50, scale: .6, rotation: 0, opacity: 1, zIndex: 2 }, B: { xPercent: -50, yPercent: -50, scale: .6, rotation: 0, opacity: 1, zIndex: 2 }, C: { xPercent: 0, yPercent: -50, scale: .6, rotation: 0, opacity: 1, zIndex: 2 } },
      { d: 'Banking-grade scale and resilience, with the control to keep building on top.', c: 'Convert an existing portfolio',
        A: { xPercent: -92, yPercent: -10, scale: .5, rotation: -8, opacity: 1, zIndex: 2 }, B: { xPercent: -10, yPercent: 0, scale: .5, rotation: 6, opacity: 1, zIndex: 2 }, C: { xPercent: -50, yPercent: -62, scale: 1.4, rotation: 0, opacity: 1, zIndex: 1 } }
    ];
    let cur = -1;
    const go = (k, instant) => {
      if (k === cur) return; const first = cur < 0; cur = k;
      tabs.forEach((t, i) => { t.classList.toggle('on', i === k); t.setAttribute('aria-selected', i === k); t.tabIndex = i === k ? 0 : -1; });
      const t = tabs[k], d = instant || first || reduce ? 0 : 1.1;
      gsap.to(rule, { y: t.offsetTop, height: t.offsetHeight, duration: d ? .7 : 0, ease: 'power3.inOut' });
      [[A, S[k].A], [B, S[k].B], [C, S[k].C]].forEach(([el, v]) => gsap.to(el, { ...v, duration: d, ease: 'power3.inOut', overwrite: true }));
      if (first) { gsap.set(desc, { opacity: 1 }); return; }
      gsap.timeline().to([desc, cta.parentNode], { y: -14, opacity: 0, duration: .22, ease: 'power2.in' })
        .add(() => { desc.textContent = S[k].d; cta.textContent = S[k].c; })
        .fromTo([desc, cta.parentNode], { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .06, ease: 'power3.out' });
    };
    tabs.forEach((t, i) => { t.addEventListener('click', () => go(i)); t.addEventListener('mouseenter', () => matchMedia('(hover:hover)').matches && go(i)); });
    $('#sel').addEventListener('keydown', e => { if (!/Arrow(Up|Down)/.test(e.key)) return; e.preventDefault(); const k = (cur + (e.key === 'ArrowDown' ? 1 : -1) + 4) % 4; go(k); tabs[k].focus(); });
    go(0); addEventListener('resize', () => { const t = tabs[cur]; gsap.set(rule, { y: t.offsetTop, height: t.offsetHeight }); });
    document.fonts && document.fonts.ready.then(() => { const t = tabs[cur]; gsap.set(rule, { y: t.offsetTop, height: t.offsetHeight }); });
    gsap.from('.frame', { clipPath: 'inset(0 0 100% 0)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.start-grid', start: 'top 75%' } });
  })();

  /* ---------------------------------------------------------------
     10. Sponsor dashboard
  --------------------------------------------------------------- */
  gsap.from('.sp-text > *', { y: 50, opacity: 0, duration: 1, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: '.sponsor', start: 'top 72%' } });
  gsap.from('.dash', { y: 100, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.dash', start: 'top 88%' } });
  (() => {
    const progs = [['Program 01', 'Consumer credit', 'Live', 82, 7500], ['Program 02', 'Prepaid', 'Live', 64, 4000], ['Program 03', 'Debit', 'Live', 47, 9000], ['Program 04', 'Commercial', 'In review', 21, 5000]];
    const rows = $('#dashRows'), panes = $$('.pane'), tabs = $$('#dashTabs button');
    rows.innerHTML = progs.map((p, i) => `<tr class="row-p ${i ? '' : 'on'}" data-i="${i}"><td>${p[0]}</td><td>${p[1]}</td><td><span class="dot ${p[2] === 'Live' ? '' : 'w'}"></span>${p[2]}</td><td class="r"><span class="vol" style="width:${p[3] * .6}px"></span>${p[3]}%</td></tr>`).join('');
    rows.addEventListener('click', e => { const tr = e.target.closest('tr'); if (!tr) return; $$('tr', rows).forEach(x => x.classList.toggle('on', x === tr)); $('#dashSel').textContent = progs[tr.dataset.i][0] + ' selected'; });
    tabs.forEach(t => t.addEventListener('click', () => { tabs.forEach(x => x.classList.toggle('on', x === t)); panes.forEach(p => p.classList.toggle('on', p.dataset.p === t.dataset.t)); }));
    const bars = $('#bars'), cap = $('#cap'), out = $('#capOut');
    bars.innerHTML = progs.map(p => `<li><span>${p[0]}</span><div class="tr"><i class="req" style="width:${p[4] / 100}%"></i><i class="eff"></i><i class="cap"></i></div><em></em></li>`).join('');
    const upd = () => { const c = +cap.value; out.textContent = '$' + c.toLocaleString('en-US');
      $$('li', bars).forEach((li, i) => { const e = Math.min(progs[i][4], c); $('.eff', li).style.width = e / 100 + '%'; $('.cap', li).style.left = c / 100 + '%'; $('em', li).textContent = '$' + e.toLocaleString('en-US'); li.classList.toggle('cl', progs[i][4] > c); }); };
    cap.addEventListener('input', upd); upd();
    const q = [['Program 02', 'Pricing change'], ['Program 04', 'New product launch'], ['Program 01', 'Limit increase']];
    const ql = $('#queue'), qf = $('#queueFoot');
    ql.innerHTML = q.map((x, i) => `<li data-i="${i}"><div>${x[1]}<small>${x[0]} · awaiting review</small></div><div class="acts"><button data-a="1">Approve</button><button data-a="0">Decline</button></div></li>`).join('');
    ql.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const li = b.closest('li'), ok = b.dataset.a === '1';
      li.classList.add('done'); $('.acts', li).outerHTML = `<span class="st ${ok ? '' : 'no'}">${ok ? 'Approved' : 'Declined'}</span>`; $('small', li).textContent = q[li.dataset.i][0] + ' · logged to live record';
      const left = $$('li:not(.done)', ql).length; qf.textContent = left ? `${left} interaction${left > 1 ? 's' : ''} awaiting review` : 'Queue clear. Every answer is backed by live data.';
    });
    setInterval(() => { const l = $('#dashLive'); if (l) { l.style.opacity = .4; setTimeout(() => l.style.opacity = 1, 250); } }, 2400);
  })();

  /* ---------------------------------------------------------------
     11. Programmes — stacking panels with pointer-led tilt
  --------------------------------------------------------------- */
  gsap.from('.progs-head > *', { y: 60, opacity: 0, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.progs-head', start: 'top 82%' } });
  const pg = $$('.prog');
  pg.forEach((p, i) => {
    const inn = $('.prog-in', p), ph = $('.pg', p);
    gsap.fromTo(ph, { scale: .88, xPercent: i % 2 ? -8 : 8 }, { scale: 1, xPercent: 0, ease: 'none', scrollTrigger: { trigger: p, start: 'top 95%', end: 'top 25%', scrub: true } });
    gsap.from($('.prog-copy', p), { y: 50, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 75%' } });
    if (pg[i + 1]) gsap.to(inn, { scale: .93, opacity: .55, ease: 'none', scrollTrigger: { trigger: pg[i + 1], start: 'top 75%', end: 'top 15%', scrub: true } });
    if (matchMedia('(hover:hover)').matches && !reduce) {
      const rx = gsap.quickTo(ph, 'rotationX', { duration: .6 }), ry = gsap.quickTo(ph, 'rotationY', { duration: .6 });
      gsap.set(ph, { transformPerspective: 1200 });
      inn.addEventListener('pointermove', e => { const r = inn.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - .5) * 8); rx(-((e.clientY - r.top) / r.height - .5) * 8); });
      inn.addEventListener('pointerleave', () => { rx(0); ry(0); });
    }
  });

  /* ---------------------------------------------------------------
     12. Close
  --------------------------------------------------------------- */
  gsap.fromTo('.close-bg', { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.close', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  gsap.from('.close-in > *', { y: 70, opacity: 0, duration: 1.2, stagger: .12, ease: 'expo.out', scrollTrigger: { trigger: '.close', start: 'top 60%' } });

  $$('input[type=range]').forEach(r => { const f = () => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); r.addEventListener('input', f); f(); });

  /* Re-measure after fonts load */
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
