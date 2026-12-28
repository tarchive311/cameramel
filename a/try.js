// The ribbon of time under the lens: pull it, let go, pick a filter. The pictures were made by the app itself.
(() => {
  const stage = document.querySelector('.stage'), menu = document.querySelector('.tongue select');
  if (menu) menu.addEventListener('change', () => { try { localStorage.setItem('lang', menu.selectedOptions[0].lang); } catch {} location.href = menu.value; });
  // On a computer the store address needs a country, or everyone gets the American store. On an iPhone the address without one opens the visitor's own store.
  const phone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (phone) for (const a of document.querySelectorAll('a[href^="https://apps.apple.com/"]')) a.href = a.href.replace(/\.com\/[a-z]{2}\//, '.com/').replace(/\?l=.*$/, '');
  if (!stage) return;

  const COUNT = 40, BEST = 35, FIRST = 9, SECONDS = 10, root = stage.dataset.root;
  const lens = stage.querySelector('.lens'), still = lens.querySelector('img'), ribbon = stage.querySelector('.ribbon i');
  const radios = [...document.querySelectorAll('.looks input')], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
  const sets = {};                       // the pictures of every filter that was asked for
  let look = radios.find(r => r.checked).value, place = BEST, speed = 0, held = null, touched = false, running = 0, last = 0, shown = '', modern = false;

  const wrap = n => ((n % COUNT) + COUNT) % COUNT;
  const step = () => ribbon.parentElement.clientHeight * 0.75 / 2;       // one picture of the ribbon is two moments

  function load(name, near) {
    const set = sets[name] ||= [];
    const order = [...Array(COUNT).keys()].sort((a, b) => Math.abs(a - near) - Math.abs(b - near));
    let next = 0;
    const more = () => {
      while (next < COUNT && set[order[next]]) next++;
      if (next >= COUNT) return;
      const n = order[next++], picture = new Image();
      set[n] = picture; picture.decoding = 'async';
      picture.onload = () => { picture.ready = true; if (name === look) draw(); more(); };
      picture.onerror = more;
      picture.src = `${root}reel/${name}/${String(n).padStart(2, '0')}.avif`;
    };
    for (let i = 0; i < 4; i++) more();
  }

  function draw() {
    const n = wrap(Math.round(place)) % COUNT;
    ribbon.style.transform = `translateX(${-(wrap(place) - COUNT / 2 + 0.5) * step()}px)`;
    const set = sets[look] || [];
    let found = null;
    for (let d = 0; d <= COUNT / 2 && !found; d++) for (const s of [n - d, n + d]) { const p = set[wrap(s)]; if (p && p.ready) { found = p; break; } }
    if (found && shown !== found.src) { shown = found.src; pen.drawImage(found, 0, 0, canvas.width, canvas.height); if (!canvas.isConnected) lens.append(canvas); }
    stage.setAttribute('aria-valuenow', n + 1);
    stage.setAttribute('aria-valuetext', stage.dataset.now.replace('{now}', new Intl.NumberFormat(document.documentElement.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n * SECONDS / COUNT)));
  }

  function tick(time) {
    const gone = Math.min(48, time - last || 16); last = time;
    if (held) { running = 0; return; }
    place += speed * gone; speed *= Math.pow(0.9955, gone);
    if (Math.abs(speed) < 0.004) {                                        // almost still: settle on a whole moment
      const goal = Math.round(place), rest = goal - place; speed = 0; place += rest * Math.min(1, gone / 90);
      if (Math.abs(rest) < 0.01) { place = goal; draw(); running = 0; return; }
    }
    draw(); running = requestAnimationFrame(tick);
  }
  const roll = () => { if (!running) { last = performance.now(); running = requestAnimationFrame(tick); } };

  stage.addEventListener('pointerdown', e => {
    if (e.button) return;
    touched = true; speed = 0; held = { id: e.pointerId, x: e.clientX, time: e.timeStamp };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (!held || e.pointerId !== held.id) return;
    const moved = -(e.clientX - held.x) / step(), gone = Math.max(1, e.timeStamp - held.time);
    place += moved; speed = speed * 0.55 + (moved / gone) * 0.45; held.x = e.clientX; held.time = e.timeStamp; draw();
  });
  const release = e => { if (!held || e.pointerId !== held.id) return; if (e.timeStamp - held.time > 90) speed = 0; held = null; if (calm) speed = 0; roll(); };
  stage.addEventListener('pointerup', release); stage.addEventListener('pointercancel', release);
  stage.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); touched = true; place += e.deltaX / step(); draw(); clearTimeout(stage.rest); stage.rest = setTimeout(roll, 140); }, { passive: false });
  stage.addEventListener('keydown', e => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key];
    if (e.key === 'Home') place = 0; else if (e.key === 'End') place = COUNT - 1; else if (by) place = Math.round(place) + by; else return;
    e.preventDefault(); touched = true; speed = 0; draw();
  });
  stage.addEventListener('dragstart', e => e.preventDefault());

  radios.forEach(r => r.addEventListener('change', () => {
    look = r.value; shown = '';
    r.closest('label').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
    if (modern) { load(look, wrap(Math.round(place))); draw(); } else still.src = `${root}looks/${look}-big.jpg`, lens.querySelectorAll('source').forEach(s => s.remove());
  }));

  // Once, when it comes into sight: from the pose to the laugh, so it is clear what the ribbon does.
  function show() {
    if (touched || calm || held) return;
    const from = FIRST, to = BEST, long = 2900, start = performance.now(); place = from;
    const go = now => {
      if (touched) return;
      const t = Math.min(1, (now - start) / long), ease = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      place = from + (to - from) * ease; draw(); if (t < 1) requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }

  const probe = new Image();
  probe.onload = () => {
    modern = true; canvas.width = canvas.height = 900; canvas.setAttribute('aria-hidden', 'true'); draw();
    new IntersectionObserver((seen, eye) => { if (seen.some(s => s.isIntersecting)) { eye.disconnect(); load(look, BEST); } }, { rootMargin: '700px' }).observe(stage);
    new IntersectionObserver((seen, eye) => {
      if (!seen.some(s => s.intersectionRatio > 0.7)) return;
      eye.disconnect(); let tries = 0;
      const wait = setInterval(() => { const n = (sets[look] || []).filter(p => p && p.ready).length; if (touched || ++tries > 60) clearInterval(wait); else if (n > COUNT * 0.9) { clearInterval(wait); show(); } }, 100);
    }, { threshold: [0.7, 0.9] }).observe(stage);
  };
  probe.onerror = () => draw();
  probe.src = `${root}looks/none.avif`;
  addEventListener('resize', draw);
})();
