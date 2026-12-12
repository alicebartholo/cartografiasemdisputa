/* Caderno — folheador de páginas com zoom (sem bibliotecas externas)
   Capa sozinha à direita; depois, páginas em pares como no InDesign.
   Zoom: roda do mouse, pinça (dois dedos), duplo clique/toque, botões − / + e teclas + / − / 0.
   Com zoom, arrastar move a página; as imagens trocam para a versão em alta resolução. */
(function () {
  const CD = window.CD, $ = CD.$;
  const K = CD.Caderno = { total: 0, spread: 0, single: false, busy: false, ready: false };
  const pad = n => String(n).padStart(2, '0');
  const src = n => `caderno/pag/${pad(n)}.webp`;
  const hi = n => `caderno/pag/h${pad(n)}.webp`;
  const thumb = n => `caderno/pag/t${pad(n)}.webp`;
  const Z = { s: 1, x: 0, y: 0, min: 1, max: 4 };

  // páginas de cada abertura (null = vazio)
  function pagesOf(s) {
    if (K.single) return [s + 1];
    if (s === 0) return [null, 1];
    const l = 2 * s, r = 2 * s + 1;
    return [l <= K.total ? l : null, r <= K.total ? r : null];
  }
  const lastSpread = () => K.single ? K.total - 1 : Math.ceil(K.total / 2);
  const spreadOfPage = n => K.single ? n - 1 : Math.floor(n / 2);
  const pageImg = n => n ? `<img src="${src(n)}" data-n="${n}" alt="Página ${n} do caderno" draggable="false" decoding="async">` : '';
  function preload(s) { [s - 1, s + 1, s + 2].forEach(x => { if (x < 0 || x > lastSpread()) return; pagesOf(x).forEach(n => { if (n) { const i = new Image(); i.src = src(n); } }); }); }

  function render() {
    const [a, b] = pagesOf(K.spread);
    const book = $('#cadBook');
    book.classList.toggle('single', K.single);
    book.classList.toggle('cover', !K.single && K.spread === 0);
    book.classList.toggle('back', !K.single && b == null);
    $('#cadL').innerHTML = K.single ? '' : pageImg(a);
    $('#cadR').innerHTML = K.single ? pageImg(a) : pageImg(b);
    const lbl = K.single ? `${a} / ${K.total}` : (K.spread === 0 ? `capa / ${K.total}` : `${[a, b].filter(Boolean).join('–')} / ${K.total}`);
    $('#cadCount').textContent = lbl;
    $('#cadPrev').disabled = K.spread === 0; $('#cadNext').disabled = K.spread >= lastSpread();
    $$thumbs().forEach(t => t.classList.toggle('on', pagesOf(K.spread).includes(+t.dataset.p)));
    const on = document.querySelector('#cadThumbs .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    preload(K.spread);
    const h = '#caderno/' + (pagesOf(K.spread).find(Boolean) || 1);
    if (location.hash !== h) history.replaceState(null, '', h);
  }
  const $$thumbs = () => Array.from(document.querySelectorAll('#cadThumbs [data-p]'));

  // ---------------------------------------------------------------- zoom
  function applyZoom(anim) {
    const wrap = $('#cadZoomWrap'), st = $('#cadStage');
    // limita o deslocamento para a página não sumir da tela
    const bw = wrap.offsetWidth * Z.s, bh = wrap.offsetHeight * Z.s, W = st.clientWidth, H = st.clientHeight;
    const mx = Math.max(0, (bw - W) / 2 + 40), my = Math.max(0, (bh - H) / 2 + 40);
    Z.x = Math.max(-mx, Math.min(mx, Z.x)); Z.y = Math.max(-my, Math.min(my, Z.y));
    wrap.style.transition = anim ? 'transform .28s ease' : 'none';
    wrap.style.transform = `translate(${Z.x}px, ${Z.y}px) scale(${Z.s})`;
    const z = Z.s > 1.02;
    $('#cadernoView').classList.toggle('zoomed', z);
    $('#cadZoomPct').textContent = Math.round(Z.s * 100) + '%';
    $('#cadZoomOut').disabled = !z;
    $('#cadZoomIn').disabled = Z.s >= Z.max - .01;
    // alta resolução quando ampliado
    if (Z.s > 1.25 && K.hiRes) document.querySelectorAll('#cadBook img[data-n]').forEach(im => {
      const h = hi(+im.dataset.n); if (im.dataset.hi) return; im.dataset.hi = 1;
      const t = new Image(); t.onload = () => { if (im.isConnected) im.src = h; }; t.src = h;
    });
  }
  // amplia mantendo fixo o ponto (cx, cy) da tela
  function zoomAt(ns, cx, cy, anim) {
    ns = Math.max(Z.min, Math.min(Z.max, ns));
    const r = $('#cadStage').getBoundingClientRect();
    const ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2);
    const k = ns / Z.s;
    Z.x = ox - (ox - Z.x) * k; Z.y = oy - (oy - Z.y) * k; Z.s = ns;
    if (ns <= 1.001) { Z.x = 0; Z.y = 0; Z.s = 1; }
    applyZoom(anim);
  }
  const center = () => { const r = $('#cadStage').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  K.zoomIn = () => zoomAt(Z.s * 1.5, ...center(), true);
  K.zoomOut = () => zoomAt(Z.s / 1.5, ...center(), true);
  K.zoomReset = () => { Z.s = 1; Z.x = 0; Z.y = 0; applyZoom(true); };

  // ---------------------------------------------------------------- folhear
  function flip(dir) {
    const to = K.spread + dir;
    if (K.busy || to < 0 || to > lastSpread()) return;
    if (Z.s > 1) K.zoomReset();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { K.spread = to; render(); return; }
    K.busy = true; $('#cadernoView').classList.add('used');
    const [ca, cb] = pagesOf(K.spread), [na, nb] = pagesOf(to);
    const leaf = document.createElement('div');
    leaf.className = 'cad-leaf ' + (K.single ? 'one' : dir > 0 ? 'fwd' : 'bwd');
    if (K.single) {
      leaf.innerHTML = `<div class="face front">${pageImg(ca)}</div>`;
      $('#cadR').innerHTML = pageImg(na);
    } else if (dir > 0) {
      leaf.innerHTML = `<div class="face front">${pageImg(cb)}</div><div class="face backf">${pageImg(na)}</div>`;
      $('#cadR').innerHTML = pageImg(nb);
    } else {
      leaf.innerHTML = `<div class="face front">${pageImg(ca)}</div><div class="face backf">${pageImg(nb)}</div>`;
      $('#cadL').innerHTML = pageImg(na);
    }
    if (K.single && dir < 0) { leaf.innerHTML = `<div class="face front">${pageImg(na)}</div>`; leaf.classList.add('in'); $('#cadR').innerHTML = pageImg(ca); }
    $('#cadBook').appendChild(leaf);
    requestAnimationFrame(() => requestAnimationFrame(() => leaf.classList.add('go')));
    setTimeout(() => { leaf.remove(); K.spread = to; render(); K.busy = false; }, 720);
  }
  K.next = () => flip(1); K.prev = () => flip(-1);
  K.goPage = n => { n = Math.max(1, Math.min(K.total, n | 0)); if (Z.s > 1) K.zoomReset(); K.spread = spreadOfPage(n); render(); };

  function layout() {
    const single = window.innerWidth < 760;
    if (single !== K.single) { const p = pagesOf(K.spread).find(Boolean) || 1; K.single = single; K.spread = spreadOfPage(p); }
    const stage = $('#cadStage'); if (!stage) return;
    const W = stage.clientWidth - 24, H = stage.clientHeight - 24, ratio = K.h / K.w;
    const pages = K.single ? 1 : 2;
    let pw = Math.min(W / pages, H / ratio); pw = Math.max(120, Math.floor(pw));
    const book = $('#cadBook'); book.style.width = pw * pages + 'px'; book.style.height = Math.round(pw * ratio) + 'px';
    Z.s = 1; Z.x = 0; Z.y = 0; applyZoom(false);
    render();
  }

  // ---------------------------------------------------------------- gestos
  function bindGestures() {
    const st = $('#cadStage'), pts = new Map();
    let start = null, pinch = null, moved = false, lastTap = 0;
    st.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      try { st.setPointerCapture(e.pointerId); } catch (_) { }
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) { moved = false; start = { x: e.clientX, y: e.clientY, zx: Z.x, zy: Z.y }; }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, s: Z.s }; moved = true; }
    });
    st.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        zoomAt(pinch.s * d / pinch.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, false); return;
      }
      if (!start) return;
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) moved = true;
      if (Z.s > 1) { Z.x = start.zx + e.clientX - start.x; Z.y = start.zy + e.clientY - start.y; applyZoom(false); }
    });
    const end = e => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (pts.size > 0 || !start) { if (pts.size === 1) { const [p] = [...pts.values()]; start = { x: p[0], y: p[1], zx: Z.x, zy: Z.y }; } return; }
      const dx = e.clientX - start.x, dy = e.clientY - start.y; start = null;
      if (e.type === 'pointercancel') return;
      if (Z.s > 1 && moved) return;                                   // com zoom: arrastar só move
      if (!moved && Z.s <= 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? K.next() : K.prev(); return; }
      if (Z.s <= 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? K.next() : K.prev(); return; }
      if (moved) return;
      // toque/clique: duplo amplia (ou volta); simples folheia pelo lado tocado
      const now = Date.now(), x = e.clientX, y = e.clientY;
      if (now - lastTap < 320) { clearTimeout(K._tapT); lastTap = 0; Z.s > 1 ? K.zoomReset() : zoomAt(2.5, x, y, true); return; }
      lastTap = now;
      if (Z.s > 1) return;
      K._tapT = setTimeout(() => {
        const r = $('#cadBook').getBoundingClientRect();
        if (x < r.left + r.width / 2) K.prev(); else K.next();
      }, 330);
    };
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    st.addEventListener('wheel', e => {
      e.preventDefault();
      const f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? .05 : .0018));
      zoomAt(Z.s * f, e.clientX, e.clientY, false);
    }, { passive: false });
  }

  K.open = async function (page) {
    if (!K.ready) {
      try { const r = await fetch('caderno/caderno.json', { cache: 'no-cache' }); const j = await r.json(); K.total = j.paginas; K.w = j.largura; K.h = j.altura; K.hiRes = !!j.alta; }
      catch (e) { $('#cadStage').innerHTML = '<p class="dz-loading" style="color:#fff">Não foi possível carregar o caderno.</p>'; return; }
      $('#cadThumbs').innerHTML = Array.from({ length: K.total }, (_, i) => `<button data-p="${i + 1}" title="Página ${i + 1}"><img src="${thumb(i + 1)}" alt="" loading="lazy"><span>${i + 1}</span></button>`).join('');
      $('#cadThumbs').onclick = e => { const b = e.target.closest('[data-p]'); if (b) K.goPage(+b.dataset.p); };
      $('#cadPrev').onclick = K.prev; $('#cadNext').onclick = K.next;
      $('#cadZoomIn').onclick = K.zoomIn; $('#cadZoomOut').onclick = K.zoomOut; $('#cadZoomPct').onclick = K.zoomReset;
      $('#cadThumbsBtn').onclick = () => $('#cadernoView').classList.toggle('thumbs-on');
      document.addEventListener('keydown', e => {
        if (!$('#cadernoView').classList.contains('on') || e.target.closest('input,textarea')) return;
        if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); K.next(); }
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); K.prev(); }
        if (e.key === 'Home') K.goPage(1); if (e.key === 'End') K.goPage(K.total);
        if (e.key === '+' || e.key === '=') K.zoomIn();
        if (e.key === '-' || e.key === '_') K.zoomOut();
        if (e.key === '0' || e.key === 'Escape') K.zoomReset();
      });
      bindGestures();
      window.addEventListener('resize', () => { if ($('#cadernoView').classList.contains('on')) layout(); });
      K.ready = true;
    }
    K.single = window.innerWidth < 760;
    K.spread = spreadOfPage(page || pagesOf(K.spread).find(Boolean) || 1);
    layout();
  };
})();
