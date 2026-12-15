/* Orquestração: abertura, modos, rotas (#mapa, #atlas/<id>/<hotspot>), edição */
(function () {
  const CD = window.CD, $ = CD.$, $$ = CD.$$;
  const App = CD.App = { mode: 'cos', lastMap: 'cos', mapReady: null };
  const isMap = m => m === 'ext' || m === 'cos';
  App.isMap = () => isMap(App.mode);

  App.setMode = function (m, push = true) {
    if (m === 'mapa') m = App.lastMap || 'cos';
    App.mode = m; if (isMap(m)) { App.lastMap = m; CD.Map.setMapa(m); }
    const arq = m === 'dossie' || m === 'caderno' || m === 'poster';
    if (arq) App.lastArq = m;
    document.body.classList.toggle('arq', arq);
    $$('.modes button').forEach(b => b.classList.toggle('on', b.dataset.mode === m || (arq && b.dataset.mode === 'dossie')));
    const sub = m === 'dossie' ? (/^(dossies|hidrovia|encantados)$/.test(App.dzDoc || '') ? 'dossies' : 'narrativas') : m;
    $$('#arqNav a').forEach(x => x.classList.toggle('on', arq && x.dataset.arq === sub));
    $('#mapView').classList.toggle('on', isMap(m));
    $('#atlasView').classList.toggle('on', m === 'atlas');
    $('#dossieView').classList.toggle('on', m === 'dossie');
    $('#cadernoView').classList.toggle('on', m === 'caderno');
    $('#posterView').classList.toggle('on', m === 'poster');
    if (m === 'poster') CD.Poster.open();
    if (m === 'dossie') loadDossie(App.dzDoc);
    if (isMap(m) && CD.Map.map) setTimeout(() => CD.Map.map.resize(), 30);
    if (m === 'atlas' && !CD.Atlas.cur) CD.Atlas.renderGallery();
    if (push && isMap(m) && location.hash !== '#' + CD.MAPAS[m].hash) history.replaceState(null, '', '#' + CD.MAPAS[m].hash);
    if (push && m === 'atlas' && !location.hash.startsWith('#atlas')) history.replaceState(null, '', '#atlas');
  };
  const dzCache = {}; let dzBound = false;
  async function loadDossie(doc) {
    doc = doc || App.dzDoc || 'narrativas'; App.dzDoc = doc;
    const box = $('#dossieBody');
    if (doc === 'narrativas' || doc === 'fabulacoes') { await renderNarrativas(box); bindDz(box);
      if (doc === 'fabulacoes') setTimeout(() => App.fabFocus ? scrollFab(App.fabFocus) : scrollToId('nv-fab'), 80); return; }
    // dossiês: os dois documentos numa única página
    if (box.dataset.doc !== 'dossies') {
      box.innerHTML = '<p class="dz-loading">Carregando os dossiês…</p>';
      try {
        for (const d of ['hidrovia', 'encantados']) if (!dzCache[d]) { const r = await fetch('dossie/' + d + '.html', { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); dzCache[d] = await r.text(); }
      } catch (e) { box.innerHTML = '<p class="dz-loading">Não foi possível carregar os dossiês. Abra o site pelo servidor local (iniciar_servidor.bat).</p>'; return; }
      box.innerHTML = `<div class="dz dz-intro"><header class="dz-head"><p class="dz-kicker">arquivo · dossiês de pesquisa</p><h1>Dossiês</h1>
        <p class="dz-lead">Dois dossiês técnicos sustentam os mapas: a hidrovia do Tapajós em disputa e os encantados e seres não humanos que a hidrovia atravessa.</p>
        <nav class="nv-nav"><a href="#dossie/hidrovia">Hidrovia em disputa</a><a href="#dossie/encantados">Encantados e não humanos</a></nav></header></div>
        <section id="dzw-hidrovia" class="dz-wrap">${dzCache.hidrovia}</section><section id="dzw-encantados" class="dz-wrap">${dzCache.encantados}</section>`;
      box.dataset.doc = 'dossies';
    }
    bindDz(box);
    if (doc === 'hidrovia' || doc === 'encantados') setTimeout(() => scrollToId('dzw-' + doc), 60); else $('#dossieView').scrollTop = 0;
  }
  function scrollToId(id) { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function fabHTML(list) {
    const e = CD.esc;
    return list.map(x => { const ims = x.imagens && x.imagens.length ? x.imagens : [x.imagem];
      return `<article class="fab-item" id="fab-${e(x.id)}">
          <figure class="fab-img${ims.length > 1 ? ' multi' : ''}">${ims.map((im, k) => `<button class="fab-zoom" data-fab-img="${e(im)}" data-fab-cap="${e(x.titulo)}${ims.length > 1 ? ' (' + (k + 1) + '/' + ims.length + ')' : ''}" title="Ampliar o bordado"><img src="${e(im)}" alt="Bordado: ${e(x.titulo)}" loading="lazy"></button>`).join('')}</figure>
          <div class="fab-txt"><p class="bor-tipo" style="background:#b8860b">${e(x.tipo || 'Fabulação')}</p>
            <h2>${e(x.titulo)}</h2>${x.lugar ? `<p class="fab-lugar">${e(x.lugar)}</p>` : ''}
            ${(x.texto || '').split(/\n\s*\n/).map(t => `<p>${e(t)}</p>`).join('')}
            ${x.precisao ? `<p class="fab-meta"><b>Localização</b> ${e(x.precisao)}</p>` : ''}
            ${x.fonte ? `<p class="fab-meta"><b>Fonte</b> ${e(x.fonte)}</p>` : ''}
            <div class="nv-act">${x.coords ? `<a class="btn sm primary" href="#fabulacao/${encodeURIComponent(x.id)}">Ver no mapa cosmológico</a>` : ''}<button class="btn sm" data-fab-img="${e(ims[0])}" data-fab-cap="${e(x.titulo)}">Ampliar o bordado</button></div>
          </div></article>`; }).join('');
  }
  function scrollFab(id) {
    const el = document.getElementById('fab-' + decodeURIComponent(id)); if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }
  /* meta-aba: as narrativas para ler em sequência, separadas pelos dois mapas */
  async function renderNarrativas(box) {
    if (box.dataset.doc === 'narrativas') return;
    box.innerHTML = '<p class="dz-loading">Carregando as narrativas…</p>';
    await App.mapReady;
    const pts = ((CD.Map.points || {}).features || []).slice().sort((a, b) => (a.properties.ordem || 999) - (b.properties.ordem || 999));
    const sec = id => {
      const fs = pts.filter(f => CD.mapaDoPonto(f.properties) === id);
      return `<section class="nv-sec" id="nv-${id}"><h2 class="nv-h">${CD.MAPAS[id].nome}<small>${fs.length} narrativas · ${CD.MAPAS[id].desc}</small></h2>
        <div class="nv-grid">${fs.map(f => { const p = f.properties; const c = CD.CATS[p.categoria] || {}; const im = (p.imagens || [])[0];
          return `<article class="nv-card" data-id="${CD.esc(p.id)}">
            <div class="nv-img" style="${im ? `background-image:url('${CD.esc(im.src)}')` : `background:${c.cor || '#333'}`}"></div>
            <div class="nv-body"><span class="cat"><i style="background:${c.cor}"></i>${CD.esc(c.nome || '')}</span><h3>${CD.esc(p.titulo)}</h3><p>${CD.esc(p.resumo || '')}</p>
            <div class="nv-act"><button class="btn sm" data-ler="${CD.esc(p.id)}">Ler</button><a class="btn sm primary" href="#mapa/${encodeURIComponent(p.id)}">Ver no mapa</a></div></div>
          </article>`; }).join('')}</div></section>`;
    };
    let fab = []; try { fab = await CD.loadFab(); } catch (e) { }
    box.innerHTML = `<div class="dz nv"><header class="dz-head"><p class="dz-kicker">arquivo · narrativas e fabulações</p><h1>Narrativas e <span>fabulações</span></h1>
      <p class="dz-lead">As histórias que atravessam os dois mapas e os bordados dos encantados. Leia aqui ou abra cada uma no lugar a que se refere.</p>
      <nav class="nv-nav"><a href="#nv-ext">${CD.MAPAS.ext.nome}</a><a href="#nv-cos">${CD.MAPAS.cos.nome}</a><a href="#nv-fab">Fabulações especulativas</a></nav></header>
      ${sec('ext')}${sec('cos')}
      <section class="nv-sec fab" id="nv-fab"><h2 class="nv-h">Fabulações especulativas<small>${fab.length} bordados · encantados e narrativas têxteis</small></h2>
        <p class="dz-lead">Bordados dos encantados e narrativas têxteis feitos à mão a partir das histórias do Baixo Tapajós. Cada peça é uma fabulação: não um registro etnográfico, mas uma forma de dar corpo, linha e lugar ao que o mapa oficial não desenha. As peças com lugar aparecem também no mapa cosmológico.</p>
        <nav class="nv-nav">${fab.map(x => `<a href="#dossie/fabulacoes/${encodeURIComponent(x.id)}" data-fab="${CD.esc(x.id)}">${CD.esc(x.titulo)}</a>`).join('')}</nav>
        ${fabHTML(fab)}</section>
      <div id="nvLeitura" class="nv-leitura"></div></div>`;
    box.dataset.doc = 'narrativas'; $('#dossieView').scrollTop = 0;
    box.querySelectorAll('[data-fab-img]').forEach(b => b.onclick = () => CD.lightbox(b.dataset.fabImg, b.dataset.fabCap));
    box.querySelectorAll('[data-fab]').forEach(a => a.onclick = ev => { ev.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); scrollFab(a.dataset.fab); });
    box.querySelectorAll('[data-ler]').forEach(b => b.onclick = () => {
      const f = pts.find(x => x.properties.id === b.dataset.ler); if (!f) return;
      const L = $('#nvLeitura'); L.innerHTML = `<div class="nv-leitura-box"><button class="btn icon nv-x" title="Fechar">${CD.icon('x')}</button>${CD.storyHTML(f.properties, `<div class="story-actions"><a class="btn sm primary" href="#mapa/${encodeURIComponent(f.properties.id)}">Ver no mapa</a></div>`)}</div>`;
      L.classList.add('on'); CD.bindLightbox(L, f.properties.imagens || []);
      $('.nv-x', L).onclick = () => L.classList.remove('on');
      L.onclick = e => { if (e.target === L) L.classList.remove('on'); };
    });
  }
  function bindDz(box) {
    if (dzBound) return; dzBound = true;
    const tip = document.createElement('div'); tip.id = 'dzTip'; document.body.appendChild(tip);
    box.addEventListener('mousemove', ev => {
      const el = ev.target.closest('[data-tip]');
      if (!el) { tip.style.display = 'none'; return; }
      tip.textContent = el.getAttribute('data-tip'); tip.style.display = 'block';
      const x = Math.min(ev.clientX + 14, window.innerWidth - tip.offsetWidth - 10); tip.style.left = x + 'px'; tip.style.top = (ev.clientY + 16) + 'px';
    });
    box.addEventListener('mouseleave', () => tip.style.display = 'none');
    box.addEventListener('click', ev => {
      const im = ev.target.closest('.dz-map img'); if (im) { CD.lightbox(im.getAttribute('src'), im.getAttribute('alt')); return; }
      const t = ev.target.closest('[data-tour]'); if (t) { ev.preventDefault(); App.startTour(t.dataset.tour); return; }
      const aEl = ev.target.closest('a[href^="#"]'); if (!aEl) return;
      const h = aEl.getAttribute('href');
      if (h.startsWith('#mapa') || h.startsWith('#fabulacao') || h.startsWith('#dossie') || h.startsWith('#extrativismo') || h.startsWith('#cosmologia')) return; // navega normalmente
      ev.preventDefault(); const el = box.querySelector(h); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  App.startTour = async function (route) {
    const m = route === 'hidrovia' ? 'ext' : route === 'encantados' ? 'cos' : (App.lastMap || 'cos');
    App.setMode(m); await App.mapReady; CD.Map.startTour(route);
  };
  App.openAtlas = function (id, hs) { location.hash = '#atlas/' + id + (hs ? '/' + hs : ''); };
  App.goMap = async function (cam, hs) {
    App.setMode(App.lastMap || 'cos');
    await App.mapReady;
    CD.Map.map.flyTo(Object.assign({ duration: 2600, essential: true }, cam));
    if (hs) {
      // marcador temporário com o título do hotspot
      const el = document.createElement('div'); el.className = 'mk'; const c = (CD.CATS[hs.categoria] || {}).cor || '#e3a857';
      el.style.background = c; el.style.color = c; el.innerHTML = `<span class="mk-label" style="opacity:1">${CD.esc(hs.titulo)}</span>`;
      const mk = new maplibregl.Marker({ element: el }).setLngLat(cam.center).addTo(CD.Map.map);
      setTimeout(() => mk.remove(), 12000);
    }
  };

  async function route() {
    const h = decodeURIComponent(location.hash.replace(/^#/, ''));
    const [m, id, hs] = h.split('/');
    if (m === 'atlas') { location.replace('#cosmologia'); return; }
    if (m === 'extrativismo' || m === 'cosmologia') { App.setMode(m === 'extrativismo' ? 'ext' : 'cos', false); return; }
    if (false) {
      App.setMode('atlas', false);
      if (id) { if (!CD.Atlas.cur || CD.Atlas.cur.id !== id) await CD.Atlas.open(id, hs); else if (hs) CD.Atlas.openHotspot(hs); }
      else if (CD.Atlas.cur) CD.Atlas.close();
    } else if (m === 'dossie') {
      App.dzDoc = id || App.dzDoc || 'narrativas';
      App.fabFocus = id === 'fabulacoes' ? hs : null;
      App.setMode('dossie', false);
    } else if (m === 'fabulacao') {
      await App.mapReady;
      App.setMode('cos', false);
      history.replaceState(null, '', '#' + CD.MAPAS.cos.hash);
      setTimeout(() => CD.Map.showFab(id), 250);
    } else if (m === 'poster') {
      App.setMode('poster', false);
    } else if (m === 'caderno') {
      App.setMode('caderno', false);
      CD.Caderno.open(+id || 0);
    } else if (m === 'mapa' || m === '') {
      if (id) {
        await App.mapReady;
        const f = CD.Map.points && CD.Map.points.features.find(x => x.properties.id === id);
        App.setMode(f ? CD.mapaDoPonto(f.properties) : (App.lastMap || 'cos'), false);
        CD.Map.openPoint(id);
      } else App.setMode(App.lastMap || 'cos', false);
    }
  }
  window.addEventListener('hashchange', () => { hideIntro(); route(); });

  function hideIntro() { if ($('#intro').style.display === 'none') return; $('#intro').classList.add('hide'); setTimeout(() => $('#intro').style.display = 'none', 800); }
  function showIntro() { $('#intro').style.display = ''; requestAnimationFrame(() => $('#intro').classList.remove('hide')); }

  App.setEditing = function (on) {
    document.body.classList.toggle('editing', on);
    $('#btnEdit').classList.toggle('on', on);
    CD.Map.setEditing(on); CD.Atlas.setEditing(on);
    if (on) {
      $('#side').classList.remove('closed');
      $$('#side .tabs [data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === 'tPoints'));
      $$('#side .tabpane').forEach(p => p.classList.toggle('on', p.id === 'tPoints'));
      $('#editHint').innerHTML = `<b>Modo edição ${CD.api.server ? '· salvando na pasta do projeto' : '· servidor local inativo'}</b><br>
        ${App.isMap() ? 'Clique no mapa para criar um ponto narrativo; clique num ponto existente para editá-lo.' : 'Nos atlas, clique sobre a obra para criar um hotspot e arraste os existentes para movê-los.'}
        ${CD.api.server ? '' : '<br><br>Sem o servidor (arquivo <b>iniciar_servidor.bat</b>), as alterações ficam só neste navegador — exporte os arquivos e coloque-os nas pastas <b>data/</b> e <b>atlas/</b>.'}
        <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn sm" id="expP">${CD.icon('download')} pontos.geojson</button><button class="btn sm" id="expA">${CD.icon('download')} atlas.json</button></div>`;
      $('#expP').onclick = () => CD.Map.exportPoints();
      $('#expA').onclick = () => CD.api.download('atlas.json', CD.Atlas.data);
      CD.toast(App.isMap() ? 'Modo edição: clique no mapa para adicionar um ponto.' : 'Modo edição: clique na obra para adicionar um ponto.');
    }
  };

  async function boot() {
    await CD.api.check();
    await CD.Atlas.load();
    CD.Atlas.init();
    $$('.modes button').forEach(b => b.onclick = () => { if (b.dataset.mode === 'atlas') location.hash = CD.Atlas.cur ? '#atlas/' + CD.Atlas.cur.id : '#atlas'; else if (b.dataset.mode === 'dossie') location.hash = App.lastArq === 'caderno' ? '#caderno' : App.lastArq === 'poster' ? '#poster' : '#dossie/' + (App.dzDoc || 'narrativas'); else if (b.dataset.mode === 'caderno') location.hash = '#caderno'; else if (b.dataset.mode === 'poster') location.hash = '#poster'; else location.hash = '#' + CD.MAPAS[b.dataset.mode].hash; });
    $('#brand').onclick = showIntro;
    $('#btnAbout').onclick = () => $('#about').classList.add('on');
    $('#btnEdit').onclick = () => App.setEditing(!document.body.classList.contains('editing'));
    $$('[data-go]').forEach(b => b.onclick = async () => {
      hideIntro(); const g = b.dataset.go;
      if (g === 'dossie') location.hash = '#dossie';
      else if (g === 'caderno') location.hash = '#caderno';
      else if (g === 'poster') location.hash = '#poster';
      else if (g === 'tour') App.startTour('principal');
      else if (g === 'ext' || g === 'cos') location.hash = '#' + CD.MAPAS[g].hash;
      else location.hash = '#cosmologia';
    });
    if (location.hash && location.hash.length > 1) hideIntro();
    if (!window.maplibregl) {
      // segunda tentativa por outra CDN
      await new Promise(res => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js'; s.onload = s.onerror = res; document.head.appendChild(s);
        const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css'; document.head.appendChild(l); setTimeout(res, 8000); });
    }
    if (!window.maplibregl) {
      CD.toast('Não foi possível carregar a biblioteca de mapas (sem internet?). Os dossiês continuam disponíveis.', true);
      App.mapReady = Promise.resolve();
      CD.Map.map = { getCenter: () => ({ lng: CD.VIEW.center[0], lat: CD.VIEW.center[1] }), getZoom: () => 8, resize() { }, flyTo() { } };
      CD.Map.points = await CD.api.load('data/pontos.geojson', { features: [] });
    } else {
      App.mapReady = CD.Map.init().catch(e => { console.error(e); CD.toast('Erro ao iniciar o mapa: ' + e.message, true); });
    }
    await route();
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
