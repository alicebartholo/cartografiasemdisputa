/* Pôster A0 — visualizador com zoom e arrasto (sem bibliotecas externas).
   Roda do mouse, pinça, duplo clique, botões − / + e teclas + / − / 0. Ao ampliar, troca para a versão em alta resolução. */
(function () {
  const CD = window.CD, $ = CD.$, $$ = CD.$$;
  const P = CD.Poster = { ready: false };
  const SRC = 'mapa/a0.webp', HI = 'mapa/a0_alta.webp';
  const Z = { s: 1, x: 0, y: 0, max: 7 };
  let img, wrap, stage, hiDone = false;

  function fit() {
    const W = stage.clientWidth - 32, H = stage.clientHeight - 32;
    const r = 4967 / 7022;
    let w = W, h = W / r; if (h > H) { h = H; w = H * r; }
    wrap.style.width = w + 'px'; wrap.style.height = h + 'px';
  }
  function apply(anim) {
    const bw = wrap.offsetWidth * Z.s, bh = wrap.offsetHeight * Z.s, W = stage.clientWidth, H = stage.clientHeight;
    const mx = Math.max(0, (bw - W) / 2 + 40), my = Math.max(0, (bh - H) / 2 + 40);
    Z.x = Math.max(-mx, Math.min(mx, Z.x)); Z.y = Math.max(-my, Math.min(my, Z.y));
    wrap.style.transition = anim ? 'transform .28s ease' : 'none';
    wrap.style.transform = `translate(${Z.x}px, ${Z.y}px) scale(${Z.s})`;
    $('#posterView').classList.toggle('zoomed', Z.s > 1.02);
    $('#posZoomPct').textContent = Math.round(Z.s * 100) + '%';
    $('#posZoomOut').disabled = Z.s <= 1.001; $('#posZoomIn').disabled = Z.s >= Z.max - .01;
    if (Z.s > 1.3 && !hiDone) {
      hiDone = true; const t = new Image();
      $('#posterView').classList.add('loading');
      // a alta resolução entra por cima da prévia só depois de decodificada (sem piscar em branco)
      t.className = 'pos-hi'; t.alt = ''; t.draggable = false; t.src = HI;
      const done = () => $('#posterView').classList.remove('loading');
      (t.decode ? t.decode() : new Promise((ok, no) => { t.onload = ok; t.onerror = no; }))
        .then(() => { wrap.appendChild(t); requestAnimationFrame(() => t.classList.add('on')); done(); }).catch(done);
    }
  }
  function zoomAt(ns, cx, cy, anim) {
    ns = Math.max(1, Math.min(Z.max, ns));
    const r = stage.getBoundingClientRect();
    const ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2), k = ns / Z.s;
    Z.x = ox - (ox - Z.x) * k; Z.y = oy - (oy - Z.y) * k; Z.s = ns;
    if (ns <= 1.001) { Z.s = 1; Z.x = 0; Z.y = 0; }
    apply(anim);
  }
  const center = () => { const r = stage.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  P.open = function () {
    if (!P.ready) {
      img = $('#posImg'); wrap = $('#posWrap'); stage = $('#posStage');
      img.src = SRC;
      $('#posZoomIn').onclick = () => zoomAt(Z.s * 1.6, ...center(), true);
      $('#posZoomOut').onclick = () => zoomAt(Z.s / 1.6, ...center(), true);
      $('#posZoomPct').onclick = () => zoomAt(1, ...center(), true);
      stage.addEventListener('wheel', e => { e.preventDefault(); $('#posterView').classList.add('used'); zoomAt(Z.s * Math.exp(-e.deltaY * 0.0018), e.clientX, e.clientY, false); }, { passive: false });
      stage.addEventListener('dblclick', e => { $('#posterView').classList.add('used'); zoomAt(Z.s > 2.5 ? 1 : Z.s * 2.2, e.clientX, e.clientY, true); });
      // arrasto e pinça
      const pts = new Map(); let last = null, pinch = null, tapT = 0;
      stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY];
        if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: Z.s }; }
        if (e.pointerType === 'touch' && pts.size === 1) { const t = Date.now(); if (t - tapT < 300) zoomAt(Z.s > 2.5 ? 1 : Z.s * 2.2, e.clientX, e.clientY, true); tapT = t; } });
      stage.addEventListener('pointermove', e => {
        if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoomAt(pinch.s * d / pinch.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, false); return; }
        if (last && Z.s > 1) { Z.x += e.clientX - last[0]; Z.y += e.clientY - last[1]; apply(false); }
        last = [e.clientX, e.clientY];
      });
      const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) last = null; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      document.addEventListener('keydown', e => {
        if (!$('#posterView').classList.contains('on') || e.target.closest('input,textarea')) return;
        if (e.key === '+' || e.key === '=') zoomAt(Z.s * 1.6, ...center(), true);
        else if (e.key === '-') zoomAt(Z.s / 1.6, ...center(), true);
        else if (e.key === '0') zoomAt(1, ...center(), true);
      });
      window.addEventListener('resize', () => { if ($('#posterView').classList.contains('on')) { fit(); apply(false); } });
      P.ready = true;
    }
    requestAnimationFrame(() => { fit(); apply(false); });
  };

  const jumpBtn = $('#posTexJump');
  if (jumpBtn) jumpBtn.onclick = () => { const t = document.querySelector('.pos-tex'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  /* mapa têxtil: galeria estática (zoom via lightbox) + encantados já bordados no site */
  $$('#posterView .tex-full [data-fab-img], #posterView .tex-grid [data-fab-img]').forEach(b => {
    b.onclick = () => CD.lightbox(b.dataset.fabImg, b.dataset.fabCap);
  });
  (async () => {
    const box = $('#texEnc'); if (!box) return;
    let fab = []; try { fab = await CD.loadFab(); } catch (e) { return; }
    const e = CD.esc;
    box.innerHTML = fab.map(x => {
      const im = (x.imagens && x.imagens[0]) || x.imagem;
      return `<figure class="tex-item"><button class="tex-zoom" data-fab-img="${e(im)}" data-fab-cap="${e(x.titulo)}"><img src="${e(im)}" alt="Bordado: ${e(x.titulo)}" loading="lazy"></button>
        <figcaption>${e(x.titulo)}<br><a class="tex-link" href="#dossie/fabulacoes/${encodeURIComponent(x.id)}">Ver na fabulação</a></figcaption></figure>`;
    }).join('');
    box.querySelectorAll('[data-fab-img]').forEach(b => b.onclick = () => CD.lightbox(b.dataset.fabImg, b.dataset.fabCap));
  })();
})();
