/* Apresentação: narrativa com mapa.
   Cada .passo dentro de uma .mapa-sec move o mapa ao entrar no centro da tela:
     data-c="lng,lat"  data-z="zoom"  data-p="inclinação"  data-b="rotação"
     data-camadas="hidrovia portos ..."   (camadas visíveis neste passo)
     data-marca="lng,lat|Rótulo|tipo"   (tipo: verm, az, halo; várias marcas separadas por ;)
   Setas do teclado, PageUp/PageDown e espaço avançam de parada em parada. */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const VERM = '#c8102e', AZUL = '#163e73', AZCL = '#6ea5dc';

  // ------------------------------------------------------------ camadas
  const CAMADAS = {
    hidrovia:   { nome: 'Hidrovia (Tapajós e Amazonas)', leg: `<i style="border-color:${VERM}"></i>` },
    comboio:    { nome: 'Rota dos comboios de grãos', leg: `<i style="border-color:${VERM};border-top-style:dashed"></i>` },
    ferrograo:  { nome: 'Ferrogrão (projetada)', leg: `<i style="border-color:${VERM};border-top-style:dotted"></i>` },
    rodovias:   { nome: 'BR-163 e Transamazônica', leg: `<i style="border-color:#fff"></i>` },
    portos:     { nome: 'Portos e terminais', leg: `<i class="pt" style="background:${VERM}"></i>` },
    ti:         { nome: 'Terras indígenas', leg: `<i class="ar" style="border-color:${AZCL};background:rgba(110,165,220,.25)"></i>` },
    borari:     { nome: 'Autodemarcação Borari', leg: `<i class="ar" style="border-color:#fff;border-style:dashed"></i>` },
    arq:        { nome: 'Sítios arqueológicos (IPHAN)', leg: `<i class="pt" style="background:#fff;width:7px;height:7px;border:0"></i>` },
    lugares:    { nome: 'Lugares de encantados (aprox.)', leg: `<i class="pt" style="background:${AZCL}"></i>` },
    naohumanos: { nome: 'Caminhos não humanos', leg: `<i style="border-color:${AZCL};border-top-style:dashed"></i>` },
    tordesilhas:{ nome: 'Tordesilhas (posição aproximada)', leg: `<i style="border-color:${VERM};border-top-style:dashed"></i>` },
    tapajos:    { nome: 'Rio Tapajós', leg: `<i style="border-color:${AZCL}"></i>` }
  };
  const LAYERS = {}; // id da camada lógica -> ids de camadas do MapLibre

  let map, pronto = false, pendente = null;
  const marcadores = [];

  function iniciaMapa() {
    if (!window.maplibregl) return;
    map = new maplibregl.Map({
      container: 'mapa',
      style: {
        version: 8,
        sources: {
          sat: { type: 'raster', tileSize: 256, maxzoom: 18,
            tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
            attribution: 'Imagens © Esri, Maxar, Earthstar Geographics' },
          ref: { type: 'raster', tileSize: 256, maxzoom: 18,
            tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'] }
        },
        layers: [
          { id: 'fundo', type: 'background', paint: { 'background-color': '#163f78' } },
          { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-saturation': -1, 'raster-contrast': 0.3, 'raster-opacity': 0.62, 'raster-brightness-min': 0.12 } }
        ]
      },
      center: [-58, -12], zoom: 3.2, interactive: false, attributionControl: { compact: true }, fadeDuration: 0
    });
    const esc = new maplibregl.ScaleControl({ maxWidth: 120, unit: 'metric' });
    map.addControl(esc, 'bottom-left');
    map.on('load', async () => {
      // move a escala para junto do norte (lado a lado)
      const el = $('.maplibregl-ctrl-scale'); if (el) $('.mapa-ui').appendChild(el);
      await carregaCamadas();
      map.addLayer({ id: 'ref', type: 'raster', source: 'ref', paint: { 'raster-opacity': 0.75 } });
      pronto = true;
      if (pendente) { ativa(pendente, true); pendente = null; }
    });
  }

  const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  function add(id, src, layer) { if (!map.getSource(src)) return; map.addLayer(Object.assign({ id, source: src, layout: { visibility: 'none' } }, layer)); }
  function reg(nome, ids) { LAYERS[nome] = ids; }

  async function carregaCamadas() {
    const [hid, com, rod, por, ti, bor, arq, lug, nh] = await Promise.all([
      get('data/hidrovia.geojson'), get('data/hv_commodities.geojson'), get('data/rodovia.geojson'), get('data/portos.geojson'),
      get('data/terras_indigenas.geojson'), get('data/borari_limites.geojson'), get('data/arqueologia.geojson'),
      get('data/en_lugares.geojson'), get('data/hv_caminhos_nao_humanos.geojson')
    ]);
    const S = (id, data) => { if (data) map.addSource(id, { type: 'geojson', data }); };
    S('ti', ti); S('bor', bor); S('arq', arq); S('lug', lug); S('nh', nh); S('hid', hid); S('com', com); S('por', por);
    if (rod) S('rod', { type: 'FeatureCollection', features: rod.features.filter(f => /BR-163|BR-230/.test(f.properties.sigla || '')) });
    // Tordesilhas (posição aproximada do meridiano, cerca de 48°30' O)
    S('tor', { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[-48.5, 8], [-48.5, -35]] } }] });
    // Rio Tapajós (eixo simplificado, de Jacareacanga à foz)
    S('tap', { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[-57.75, -7.2], [-57.2, -6.45], [-56.8, -5.6], [-56.3, -4.8], [-55.98, -4.28], [-55.6, -3.95], [-55.3, -3.45], [-55.1, -2.95], [-54.95, -2.6], [-54.72, -2.42]] } }] });

    add('ti-f', 'ti', { type: 'fill', paint: { 'fill-color': AZCL, 'fill-opacity': 0.2 } });
    add('ti-l', 'ti', { type: 'line', paint: { 'line-color': AZCL, 'line-width': 1.4 } });
    reg('ti', ['ti-f', 'ti-l']);
    add('arq-c', 'arq', { type: 'circle', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 1.6, 12, 4], 'circle-color': '#fff', 'circle-opacity': 0.85 } });
    reg('arq', ['arq-c']);
    add('rod-l', 'rod', { type: 'line', paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1.2, 10, 3], 'line-opacity': 0.9 } });
    reg('rodovias', ['rod-l']);
    add('tap-l', 'tap', { type: 'line', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': AZCL, 'line-width': 5, 'line-opacity': 0.85, 'line-blur': 1 } });
    reg('tapajos', ['tap-l']);
    add('hid-c', 'hid', { type: 'line', paint: { 'line-color': '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 2.5, 11, 7], 'line-opacity': 0.5 } });
    add('hid-l', 'hid', { type: 'line', layout: { 'line-cap': 'round' }, paint: { 'line-color': VERM, 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 1.6, 11, 4.5] } });
    reg('hidrovia', ['hid-c', 'hid-l']);
    add('com-l', 'com', { type: 'line', filter: ['in', ['get', 'tipo'], ['literal', ['comboio', 'navio']]], paint: { 'line-color': VERM, 'line-width': 2.6, 'line-dasharray': [2, 1.4] } });
    reg('comboio', ['com-l']);
    add('fer-l', 'com', { type: 'line', filter: ['==', ['get', 'tipo'], 'ferrograo'], paint: { 'line-color': VERM, 'line-width': 2.2, 'line-dasharray': [0.6, 1.4] } });
    reg('ferrograo', ['fer-l']);
    add('por-c', 'por', { type: 'circle', paint: { 'circle-radius': 6, 'circle-color': VERM, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
    add('ter-c', 'com', { type: 'circle', filter: ['==', ['get', 'tipo'], 'terminal'], paint: { 'circle-radius': 6, 'circle-color': VERM, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
    reg('portos', ['por-c', 'ter-c']);
    add('bor-f', 'bor', { type: 'fill', filter: ['==', ['get', 'tipo'], 'auto'], paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.14 } });
    add('bor-l', 'bor', { type: 'line', filter: ['==', ['get', 'tipo'], 'auto'], paint: { 'line-color': '#ffffff', 'line-width': 2.6, 'line-dasharray': [2, 1] } });
    add('bor-fu', 'bor', { type: 'line', filter: ['==', ['get', 'tipo'], 'funai'], paint: { 'line-color': AZCL, 'line-width': 1.6 } });
    reg('borari', ['bor-f', 'bor-l', 'bor-fu']);
    add('lug-h', 'lug', { type: 'circle', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 10, 12, 40], 'circle-color': AZCL, 'circle-opacity': 0.28, 'circle-blur': 0.8 } });
    add('lug-c', 'lug', { type: 'circle', paint: { 'circle-radius': 4, 'circle-color': AZCL, 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } });
    reg('lugares', ['lug-h', 'lug-c']);
    add('nh-l', 'nh', { type: 'line', paint: { 'line-color': AZCL, 'line-width': 2.4, 'line-dasharray': [1.5, 1.2] } });
    reg('naohumanos', ['nh-l']);
    add('tor-l', 'tor', { type: 'line', paint: { 'line-color': VERM, 'line-width': 2.4, 'line-dasharray': [3, 2] } });
    reg('tordesilhas', ['tor-l']);
  }

  function mostraCamadas(lista) {
    Object.entries(LAYERS).forEach(([nome, ids]) => {
      const on = lista.includes(nome);
      ids.forEach(id => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'));
    });
    const leg = $('.legenda-mapa');
    const itens = lista.filter(n => CAMADAS[n]);
    leg.innerHTML = itens.map(n => `<div>${CAMADAS[n].leg}<span>${CAMADAS[n].nome}</span></div>`).join('');
    leg.classList.toggle('tem', itens.length > 0);
  }

  function marca(str) {
    marcadores.splice(0).forEach(m => m.remove());
    if (!str) return;
    str.split(';').forEach(s => {
      const [ll, rot, tipo] = s.split('|').map(x => x && x.trim());
      const [lng, lat] = ll.split(',').map(Number);
      const el = document.createElement('div');
      if (tipo === 'halo') el.className = 'halo';
      else if (rot) { el.className = 'rotulo' + (tipo === 'az' ? ' az' : ''); el.textContent = rot; }
      else el.className = 'pulso' + (tipo === 'az' ? ' az' : '');
      const anchor = rot && tipo !== 'halo' ? 'bottom' : 'center';
      marcadores.push(new maplibregl.Marker({ element: el, anchor, offset: anchor === 'bottom' ? [0, -14] : [0, 0] }).setLngLat([lng, lat]).addTo(map));
      if (rot && tipo !== 'halo') { const d = document.createElement('div'); d.className = 'pulso' + (tipo === 'az' ? ' az' : ''); d.style.transform = 'scale(.7)'; marcadores.push(new maplibregl.Marker({ element: d }).setLngLat([lng, lat]).addTo(map)); }
    });
  }

  let atual = null;
  function ativa(p, salto) {
    if (!map) return;
    if (!pronto) { pendente = p; return; }
    if (atual === p && !salto) return;
    atual = p;
    const d = p.dataset;
    const [lng, lat] = (d.c || '-55,-3').split(',').map(Number);
    const alvo = { center: [lng, lat], zoom: +(d.z || 7), pitch: +(d.p || 0), bearing: +(d.b || 0) };
    const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (salto || reduz) map.jumpTo(alvo); else map.flyTo(Object.assign(alvo, { duration: +(d.dur || 2600), essential: true, curve: 1.5 }));
    mostraCamadas((d.camadas || '').split(/\s+/).filter(Boolean));
    marca(d.marca);
  }

  // ------------------------------------------------------------ rolagem
  function observa() {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) ativa(e.target); }), { rootMargin: '-42% 0px -42% 0px' });
    $$('.mapa-sec .passo').forEach(p => io.observe(p));
    // primeiro passo de cada seção de mapa também é acionado quando a seção chega
    const io2 = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { document.body.classList.add('no-mapa'); const p = $('.passo', e.target); if (p && atual?.closest('.mapa-sec') !== e.target) ativa(p); }
    }), { rootMargin: '0px 0px -30% 0px' });
    $$('.mapa-sec').forEach(s => io2.observe(s));
    // revelações
    const io3 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); io3.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    $$('.rev').forEach(el => io3.observe(el));
  }

  function aoRolar() {
    const h = document.documentElement;
    $('.progresso').style.width = (100 * h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) + '%';
    // mapa visível? (alguma seção de mapa cobrindo o meio da tela)
    const meio = innerHeight / 2;
    const emMapa = $$('.mapa-sec').some(s => { const r = s.getBoundingClientRect(); return r.top < meio && r.bottom > meio; });
    document.body.classList.toggle('no-mapa', emMapa);
    // capítulo atual
    let tit = '';
    $$('[data-titulo]').forEach(s => { if (s.getBoundingClientRect().top < meio) tit = s.dataset.titulo; });
    $('.cap-atual').textContent = tit;
  }

  // ------------------------------------------------------------ teclado: de parada em parada
  function paradas() { return $$('[data-parada], .mapa-sec .passo, .cap .corpo > *, .estudo'); }
  function vai(dir) {
    const ps = paradas().map(el => ({ el, y: el.getBoundingClientRect().top + scrollY - (innerHeight - Math.min(el.offsetHeight, innerHeight)) / 2 })).sort((a, b) => a.y - b.y);
    const y = scrollY;
    const alvo = dir > 0 ? ps.find(p => p.y > y + 8) : [...ps].reverse().find(p => p.y < y - 8);
    if (alvo) window.scrollTo({ top: Math.max(0, alvo.y), behavior: 'smooth' });
  }
  document.addEventListener('keydown', e => {
    if ($('.leitor.aberto') || $('.visor.aberto')) return;
    if (e.target.closest('input, textarea')) return;
    if (['ArrowDown', 'PageDown', ' ', 'ArrowRight'].includes(e.key)) { e.preventDefault(); vai(1); }
    else if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); vai(-1); }
    else if (e.key === 'Escape') $('.menu').classList.remove('aberto');
  });

  // ------------------------------------------------------------ menu
  function montaMenu() {
    const ol = $('.menu ol');
    ol.innerHTML = $$('[data-menu]').map(s => `<li><a href="#${s.id}"><b>${s.dataset.num || ''}</b><span>${s.dataset.menu}</span></a></li>`).join('');
    $('#btnMenu').onclick = () => $('.menu').classList.add('aberto');
    $('.menu .fechar').onclick = () => $('.menu').classList.remove('aberto');
    ol.addEventListener('click', e => { if (e.target.closest('a')) $('.menu').classList.remove('aberto'); });
  }

  // ------------------------------------------------------------ visor de imagens
  function visor() {
    const v = $('.visor');
    document.addEventListener('click', e => {
      const img = e.target.closest('.zoomavel img, img.zoomavel'); if (!img) return;
      $('img', v).src = img.dataset.full || img.src;
      const cap = img.closest('figure')?.querySelector('figcaption');
      $('.leg', v).innerHTML = cap ? cap.innerHTML : (img.alt || '');
      v.classList.add('aberto');
    });
    v.addEventListener('click', e => { if (e.target === v || e.target.closest('.x')) v.classList.remove('aberto'); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') v.classList.remove('aberto'); });
  }

  // ------------------------------------------------------------ leitor do ensaio (caderno)
  const L = { total: 27, s: 0, base: 'ensaio/pag/', zoom: false };
  const pad = n => String(n).padStart(2, '0');
  const umaPorVez = () => innerWidth < 900;
  function folhasDe(s) { if (umaPorVez()) return [s + 1]; if (s === 0) return [1]; return [2 * s, 2 * s + 1].filter(n => n <= L.total); }
  const ultima = () => umaPorVez() ? L.total - 1 : Math.floor(L.total / 2);
  function desenhaLeitor() {
    const el = $('.leitor'), fs = folhasDe(L.s);
    $('.folhas', el).innerHTML = fs.map(n => `<img src="${L.base}${L.zoom ? 'h' : ''}${pad(n)}.webp" alt="Página ${n} do ensaio">`).join('');
    $('.cont', el).textContent = `${fs.join('–')} / ${L.total}`;
    $('.ant', el).disabled = L.s <= 0; $('.prox', el).disabled = L.s >= ultima();
    $$('.miniaturas img', el).forEach(t => t.classList.toggle('on', fs.includes(+t.dataset.n)));
    const on = $('.miniaturas .on', el); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
    $('.palco', el).scrollTop = 0;
  }
  function leitor() {
    const el = $('.leitor');
    $('.miniaturas', el).innerHTML = Array.from({ length: L.total }, (_, i) => `<img src="${L.base}t${pad(i + 1)}.webp" data-n="${i + 1}" alt="">`).join('');
    $('.miniaturas', el).onclick = e => { const n = +e.target.dataset.n; if (!n) return; L.s = umaPorVez() ? n - 1 : Math.floor(n / 2); desenhaLeitor(); };
    $('.ant', el).onclick = () => { L.s = Math.max(0, L.s - 1); desenhaLeitor(); };
    $('.prox', el).onclick = () => { L.s = Math.min(ultima(), L.s + 1); desenhaLeitor(); };
    $('.zbt', el).onclick = () => { L.zoom = !L.zoom; el.classList.toggle('zoom', L.zoom); $('.zbt', el).textContent = L.zoom ? 'Ajustar à tela' : 'Ampliar'; desenhaLeitor(); };
    $('.x', el).onclick = () => { el.classList.remove('aberto'); document.body.style.overflow = ''; };
    $$('[data-abre-ensaio]').forEach(b => b.onclick = e => { e.preventDefault(); el.classList.add('aberto'); document.body.style.overflow = 'hidden'; desenhaLeitor(); });
    document.addEventListener('keydown', e => {
      if (!el.classList.contains('aberto')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); $('.prox', el).click(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); $('.ant', el).click(); }
      else if (e.key === 'Escape') $('.x', el).click();
    });
  }

  // ------------------------------------------------------------ início
  document.addEventListener('DOMContentLoaded', () => {
    montaMenu(); visor(); leitor(); observa();
    addEventListener('scroll', aoRolar, { passive: true }); aoRolar();
    iniciaMapa();
    if (location.hash === '#ensaio') $('[data-abre-ensaio]')?.click();
  });
})();
