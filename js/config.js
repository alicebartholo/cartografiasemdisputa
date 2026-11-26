/* Configuração geral: categorias, mapas base, camadas */
window.CD = window.CD || {};

CD.CATS = {
  aguas:      { nome: 'Águas & Ser-Rio',          cor: '#2f6fd0' },
  encantes:   { nome: 'Encantes & Fundo',         cor: '#7b5cc4' },
  memoria:    { nome: 'Memória & Arqueologia',    cor: '#c07a2c' },
  territorio: { nome: 'Território & Resistência', cor: '#2f8a4e' },
  capital:    { nome: 'Infraestrutura & Capital', cor: '#c8102e' },
  ruptura:    { nome: 'Ruptura ecológica',        cor: '#e0b000' }
};

/* Dois mapas geográficos: cada camada pertence a um deles ou aos dois */
CD.MAPAS = {
  ext: { nome: 'Mapa do extrativismo', hash: 'extrativismo', cats: ['capital', 'ruptura', 'territorio'],
    desc: 'As linhas do planejamento: hidrovia das commodities, portos, estradas, Ferrogrão e o desmatamento que elas puxam.' },
  cos: { nome: 'Mapa cosmológico', hash: 'cosmologia', cats: ['aguas', 'encantes', 'memoria', 'territorio'],
    desc: 'As redes vivas: encantados, seres do rio, caminhos das comunidades, a TI Borari, a arqueologia e as águas.' }
};
const AMBOS = ['ext', 'cos'];
CD.LAYER_MAPAS = {
  pontos: AMBOS, ti: AMBOS, quilombos: AMBOS, comunidades: AMBOS, uc: AMBOS,
  hv_com: ['ext'], rodovia: ['ext'], portos: ['ext'], urb: ['ext'], desm_acum: ['ext'], focos_30d: ['ext'], focos_inpe: ['ext'],
  en_lug: ['cos'], en_bord: ['cos'], bor_pts: ['cos'], bor_lim: ['cos'], arq: ['cos'], agua: AMBOS
};
// mapa de cada ponto narrativo: percurso primeiro, depois categoria
CD.mapaDoPonto = p => p.percurso === 'hidrovia' ? 'ext' : p.percurso === 'encantados' ? 'cos' : (['capital', 'ruptura'].includes(p.categoria) ? 'ext' : 'cos');

CD.VIEW = { center: [-55.05, -3.05], zoom: 7.1, pitch: 0, bearing: 0 };
CD.BOUNDS = [[-59.5, -6.6], [-51.2, 0.3]];

CD.BASEMAPS = [
  { id: 'ciano', nome: 'Cianotipia', padrao: true, thumb: 'media/capa_cianotipia.jpg', src: 'sat',
    tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], attr: 'Imagens © Esri, Maxar, Earthstar Geographics', max: 18,
    fundo: '#163f78', paint: { 'raster-saturation': -1, 'raster-contrast': 0.35, 'raster-opacity': 0.5, 'raster-brightness-min': 0.15 }, relevo: 0.35 },
  { id: 'figura', nome: 'Figura-fundo', thumb: '', color: '#ffffff', agua: '#0d2c45', relevo: 0.25, attr: '' },
  { id: 'sat', nome: 'Satélite', thumb: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/6/32/22',
    tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], attr: 'Imagens © Esri, Maxar, Earthstar Geographics', labels: true, max: 18 },
  { id: 'topo', nome: 'Topográfico', thumb: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/6/32/22',
    tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}'], attr: '© Esri, HERE, Garmin, USGS, OpenStreetMap', max: 18 },
  { id: 'dark', nome: 'Noturno', thumb: 'https://a.basemaps.cartocdn.com/dark_all/6/22/32.png',
    tiles: ['https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png', 'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png'], attr: '© OpenStreetMap © CARTO', max: 19 },
  { id: 'light', nome: 'Claro', thumb: 'https://a.basemaps.cartocdn.com/light_all/6/22/32.png',
    tiles: ['https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png', 'https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png'], attr: '© OpenStreetMap © CARTO', max: 19 },
  { id: 'papel', nome: 'Papel', thumb: '', color: '#f6f4ee', relevo: 0.85, attr: '' }
];

/* Cada camada: id, grupo, nome, arquivo, tipo, pintura, legenda, info (atributos para o painel) */
const yearRamp = ['interpolate', ['linear'], ['get', 'y'], 2008, '#f7e27c', 2013, '#f3b94a', 2018, '#ea7d33', 2022, '#d8452a', 2025, '#a5161a'];

CD.GROUPS = [
  { id: 'narr', nome: 'Narrativas' },
  { id: 'hv', nome: 'Hidrovia em disputa · pesquisa 2026' },
  { id: 'en', nome: 'Encantados e não humanos · pesquisa 2026' },
  { id: 'bor', nome: 'TI Borari de Alter do Chão · autodemarcação 2025' },
  { id: 'terr', nome: 'Povos & territórios' },
  { id: 'mem', nome: 'Memória' },
  { id: 'agua', nome: 'Águas' },
  { id: 'infra', nome: 'Infraestrutura & capital' },
  { id: 'fogo', nome: 'Queimadas · monitoramento' },
  { id: 'desm', nome: 'Desmatamento (PRODES)' }
];

CD.LAYERS = [
  // ---------------- narrativas (HTML markers)
  { id: 'pontos', grupo: 'narr', nome: 'Pontos narrativos', sub: 'histórias, imagens e relatos', tipo: 'html', on: true, sw: { cor: '#e3a857', forma: 'dot' },
    desc: 'Pontos criados no próprio geoportal (modo Editar). Cada ponto guarda texto, imagens, fontes e uma vista de câmera 3D.' },

  // ---------------- hidrovia em disputa (pesquisa out/2026)
  { id: 'hv_com', grupo: 'hv', nome: 'Hidrovia das commodities', sub: 'rota da soja e do milho, hidrovias oficiais (ANTAQ) + notícias e impactos', arquivo: 'data/hv_commodities.geojson', tipo: 'misto', on: true, raio: 7,
    corLinha: ['match', ['get', 'tipo'], 'comboio', '#c8102e', 'navio', '#7a0a1c', 'ferrograo', '#e07b00', 'antaq', '#ff8a70', '#c8102e'],
    largura: ['interpolate', ['linear'], ['zoom'], 5, ['match', ['get', 'tipo'], 'comboio', 3.2, 'antaq', 1.2, 2.2], 11, ['match', ['get', 'tipo'], 'comboio', 7, 'antaq', 2.2, 4]],
    corExpr: ['match', ['get', 'tipo'], 'terminal', '#c8102e', 'dragagem', '#ff7a1a', 'comunidade', '#2f8a4e', 'sagrado', '#7b5cc4', 'fauna', '#2f6fd0', 'mobilizacao', '#e0b000', 'politica', '#111111', '#888888'],
    sw: { cor: '#c8102e', forma: 'line' },
    legenda: [['#c8102e', 'Rota dos comboios de grãos (Miritituba → Santarém)'], ['#7a0a1c', 'Exportação por navios'], ['#e07b00', 'Ferrogrão projetada'], ['#ff8a70', 'Hidrovias oficiais (ANTAQ / SNV)'], ['#c8102e', '● Porto / terminal'], ['#ff7a1a', '● Dragagem'], ['#2f8a4e', '● Comunidade afetada'], ['#7b5cc4', '● Lugar sagrado / arqueológico'], ['#2f6fd0', '● Fauna e clima'], ['#e0b000', '● Mobilização'], ['#111111', '● Decisão política / projeto']],
    desc: 'O corredor de escoamento de commodities pelo Tapajós (Arco Norte), sobre a rede hidroviária oficial (ANTAQ / SNV), e, ao longo dele, pontos com notícias, relatórios e ações judiciais sobre o que a hidrovia degrada: portos, dragagem, comunidades, lugares sagrados, fauna e as lutas contra ela (até out/2026).',
    titulo: p => p.nome,
    info: p => p.kind === 'rota' ? [['Ciclo', p.ciclo], ['Descrição', p.descricao], ['Fontes', p.fonte], ['Link', p.url]] : [['Tema', p.categoria], ['O que acontece', p.situacao], ['Atores', p.atores], ['Impactos', p.impactos], ['Localização', p.precisao], ['Fontes', p.fonte], ['Link', p.url]] },
  // ---------------- encantados e não humanos (pesquisa out/2026)
  { id: 'en_lug', grupo: 'en', nome: 'Lugares encantados, sagrados e fauna', sub: 'Fundo, cemitérios, pedrais, botos e tucuxis · aproximado', arquivo: 'data/en_lugares.geojson', tipo: 'circle', on: true, raio: 7.5,
    corExpr: ['match', ['get', 'tipo'], 'fundo', '#4b2a8a', 'encantado', '#7b5cc4', 'cemiterio', '#1b1b1b', 'pedral', '#b08a3c', 'fauna', '#2f6fd0', '#888'],
    sw: { cor: '#7b5cc4', forma: 'dot' },
    legenda: [['#4b2a8a', 'O Fundo (trecho de dragagem)'], ['#7b5cc4', 'Lugar encantado / de respeito'], ['#1b1b1b', 'Cemitério / antepassados'], ['#b08a3c', 'Pedral / corredeira sagrada'], ['#2f6fd0', 'Fauna ameaçada']],
    desc: 'Lugares ligados aos encantados, aos mortos e aos animais do rio, com as ameaças associadas à hidrovia e a obras da mesma rota. Localizações aproximadas e indicativas: muitos lugares sagrados não devem ser expostos com precisão.',
    titulo: p => p.nome, info: p => [['Seres', p.ser], ['Ameaça', p.ameaca], ['Relato / dado', p.relato], ['Localização', p.precisao], ['Fontes', p.fonte], ['Link', p.url]] },

  { id: 'en_bord', grupo: 'en', nome: 'Encantados bordados', sub: 'Cobra Grande (Lago Verde) · Mulher de Dourado (TI Bragança-Marituba)', arquivo: 'data/encantados_bordados.geojson', tipo: 'bordado', on: true,
    obras: [
      { src: 'media/encantado_cobra_grande.webp', coords: [[-54.9558, -2.4865], [-54.9502, -2.4865], [-54.9502, -2.5045], [-54.9558, -2.5045]] },
      { src: 'media/encantado_mulher_dourado.webp', coords: [[-55.1007, -3.025], [-55.0893, -3.025], [-55.0893, -3.051], [-55.1007, -3.051]] }
    ],
    sw: { cor: '#e8b62c', forma: 'dot' },
    legenda: [['#e8b62c', 'Encantado bordado à mão, georreferenciado']],
    desc: 'Encantados da cartografia têxtil, bordados à mão e colocados no mapa onde vivem. A Cobra Grande está na divisa do Lago Verde com o Tapajós, em Alter do Chão. A Mulher de Dourado está na TI Munduruku Bragança-Marituba. As posições de lugares sagrados são indicativas.',
    titulo: p => p.nome,
    corpo: p => p.tipo === 'encantado' ? `<p class="bor-tipo" style="background:#b8860b">Encantado</p><h3 class="bor-h">${CD.esc(p.lugar || '')}</h3><p class="bor-txt">${CD.esc(p.texto || '')}</p>` : `<p class="bor-txt">${CD.esc(p.descricao || '')}</p>`,
    info: p => [['Localização', p.precisao], ['Fonte', p.fonte]] },

  // ---------------- TI Borari (Relatório de Autodemarcação, NEPES-UFOPA 2025)
  { id: 'bor_pts', grupo: 'bor', nome: 'Pontos de referência Borari', sub: 'sementes de olho-de-cabra · pontos de campo do relatório', arquivo: 'data/borari_pontos.geojson', tipo: 'seed', on: true,
    sw: { cor: '#d2431f', forma: 'dot' },
    legenda: [['#d2431f', 'Ponto de referência coletado em campo (drone com GPS)'], ['#8a1d10', 'Lugar sagrado citado no relatório (posição aproximada)']],
    desc: 'Os dez pontos de referência da autodemarcação (aldeias, lagos de pesca, pontas de praia e áreas de habitação), coletados em campo entre julho de 2024 e fevereiro de 2025, e dois lugares sagrados citados no relatório. Cada ponto é marcado com uma semente de olho-de-cabra, como na cartografia têxtil.',
    titulo: p => (p.n ? p.n + ' · ' : '') + p.nome,
    corpo: p => `<p class="bor-tipo">${CD.esc(p.categoria || '')}</p>
      <h3 class="bor-h">Importância para o povo Borari</h3>
      <p class="bor-txt">${CD.esc(p.importancia || '')}</p>
      ${p.depoimento ? `<blockquote class="bor-dep">“${CD.esc(p.depoimento)}”<cite>— ${CD.esc(p.depoimento_fonte || '')}</cite></blockquote>` : ''}`,
    info: p => [['Coleta em campo', p.data], ['Coordenadas', p.coord], ['Localização', p.precisao], ['Fonte', p.fonte]] },
  { id: 'bor_lim', grupo: 'bor', nome: 'Limites da TI Borari', sub: 'autodemarcação × delimitação FUNAI/INCRA', arquivo: 'data/borari_limites.geojson', tipo: 'line', on: true,
    corExpr: ['match', ['get', 'tipo'], 'auto', '#ff3355', '#9be37a'], largura: ['match', ['get', 'tipo'], 'auto', 3, 1.6], dash: [2.2, 1.3],
    sw: { cor: '#ff3355', forma: 'line' },
    legenda: [['#ff3355', 'Autodemarcação Borari (2025), em ponto alinhavo'], ['#9be37a', 'Delimitação FUNAI/INCRA (RCID 2009)']],
    desc: 'Contorno da autodemarcação feita pelo povo Borari com o NEPES-UFOPA, que inclui o Lago Verde e parte do Rio Tapajós, porque “água é território”. Em verde, a área de interesse da FUNAI/INCRA, que deixa de fora o Lago Verde e as pontas de praia. Ambos digitalizados da Figura 3 do relatório e georreferenciados pelos pontos de campo (precisão aproximada).',
    titulo: p => p.nome, info: p => [['Sobre', p.descricao], ['Precisão', p.precisao], ['Fonte', p.fonte]] },

  // ---------------- territórios
  { id: 'ti', grupo: 'terr', nome: 'Terras indígenas', sub: 'FUNAI', arquivo: 'data/terras_indigenas.geojson', tipo: 'fill', on: true,
    cor: '#c8102e', opac: 0.22, linha: '#ff5a6e', sw: { cor: '#c8102e' },
    desc: 'Terras indígenas no recorte da área de estudo, com nome, povo e fase do processo de demarcação (FUNAI, GeoServer, consulta em nov/2026).',
    titulo: p => p.nome || 'Terra indígena',
    info: p => [['Povo', p.povo], ['Fase', p.fase], ['Modalidade', p.modalidade], ['Área', p.area_ha != null ? Number(p.area_ha).toLocaleString('pt-BR') + ' ha' : ''], ['Municípios', p.municipios], ['Fonte', 'FUNAI']] },
  { id: 'comunidades', grupo: 'terr', nome: 'Comunidades, aldeias e quilombos', sub: 'todo o recorte · OSM + FUNAI + INCRA + pesquisas UFPA/UFOPA', arquivo: 'data/comunidades_recorte.geojson', tipo: 'circle', on: true, raio: 3.6,
    corExpr: ['match', ['get', 'tipo'], 'aldeia', '#c8102e', 'quilombola', '#e0a030', '#f2efe6'], sw: { cor: '#c8102e', forma: 'dot' },
    legenda: [['#c8102e', 'Aldeia indígena'], ['#e0a030', 'Comunidade quilombola'], ['#f2efe6', 'Comunidade / vila']],
    desc: 'Comunidades, vilas, aldeias e quilombos do recorte da pesquisa, a partir dos povoados do OpenStreetMap. Aldeias: pontos dentro de terras indígenas (FUNAI) ou identificados em pesquisas da UFPA/UFOPA; quilombos: pontos dentro de territórios quilombolas (INCRA). Lista em construção — muitas aldeias e comunidades ainda não estão mapeadas no OSM.',
    titulo: p => p.nome,
    info: p => [['Tipo', p.tipo === 'aldeia' ? 'Aldeia indígena' : p.tipo === 'quilombola' ? 'Comunidade quilombola' : 'Comunidade / vila'], ['Povo', p.povo], ['Território', p.territorio], ['Localização', p.fonte_local], ['Identificação', p.fonte_tipo]] },
  { id: 'quilombos', grupo: 'terr', nome: 'Territórios quilombolas', sub: 'INCRA', arquivo: 'data/quilombos.geojson', tipo: 'fill', on: true,
    cor: '#b06ad8', opac: 0.35, linha: '#e2c2ff', sw: { cor: '#b06ad8' },
    desc: 'Territórios quilombolas (INCRA) do Baixo Amazonas e Baixo Tapajós.',
    info: () => [['Fonte', 'INCRA'], ['Observação', 'Polígonos dissolvidos — sem atributos por comunidade neste arquivo']] },
  { id: 'uc', grupo: 'terr', nome: 'Unidades de conservação', sub: 'ICMBio — federais', arquivo: 'data/icmbio.geojson', tipo: 'fill', on: true,
    corExpr: ['match', ['get', 'categoria'], 'FLONA', '#2e8b4e', 'RESEX', '#e0a030', 'APA', '#b7d98a', '#2a8f8a'], opac: 0.26,
    linha: ['match', ['get', 'categoria'], 'FLONA', '#7be0a0', 'RESEX', '#ffd27a', 'APA', '#dff0c4', '#8fe0dc'], sw: { cor: '#2e8b4e' },
    legenda: [['#2e8b4e', 'Floresta Nacional (Flona) — ex.: Flona do Tapajós'], ['#e0a030', 'Reserva Extrativista (Resex) — ex.: Resex Tapajós-Arapiuns'], ['#b7d98a', 'Área de Proteção Ambiental (APA do Tapajós)'], ['#2a8f8a', 'Proteção integral (Parna, Esec, Rebio)']],
    desc: 'Unidades de conservação federais (ICMBio): Flona do Tapajós, Resex Tapajós-Arapiuns, APA do Tapajós, Parna da Amazônia, entre outras.',
    titulo: p => p.nome, info: p => [['Categoria', p.categoria], ['Grupo', p.grupo === 'PI' ? 'Proteção integral' : 'Uso sustentável'], ['Criação', p.ano], ['Ato legal', p.ato], ['Municípios', p.municipios], ['Jurisdição', p.jurisdicao]] },
  { id: 'urb', grupo: 'terr', nome: 'Áreas urbanizadas', sub: 'IBGE', arquivo: 'data/areas_urbanizadas.geojson', tipo: 'fill', on: true,
    cor: '#f1e4c4', opac: 0.55, linha: '#fff4d8', sw: { cor: '#f1e4c4' },
    titulo: p => 'Área urbanizada — ' + (p.nome || ''), info: p => [['UF', p.uf], ['Densidade', p.densidade], ['Porte', p.categoria]] },

  // ---------------- memória
  { id: 'arq', grupo: 'mem', nome: 'Sítios arqueológicos', sub: 'IPHAN — 546 sítios · mapa de calor', arquivo: 'data/arqueologia.geojson', tipo: 'calor', on: true,
    corExpr: ['match', ['get', 'classificacao'], 'Pré-colonial', '#f0b35e', 'Pré-colonial e Histórico', '#e58f4a', 'Histórico', '#c9c3b5', '#a9876a'],
    sw: { cor: '#e8503a', forma: 'dot' },
    legenda: [['#fde0d6', 'Poucos sítios'], ['#f4927a', ''], ['#e0412c', ''], ['#9e0f12', 'Maior concentração de sítios'], ['#f0b35e', '● De perto (zoom), cada sítio aparece como ponto: clique para ver a ficha']],
    desc: 'Cadastro Nacional de Sítios Arqueológicos (IPHAN), mostrado como mapa de calor: quanto mais escuro o vermelho, maior a concentração de sítios. Ao aproximar o mapa, os sítios aparecem um a um. Terra preta, cerâmica tapajônica e assentamentos de longa duração revelam séculos de manejo do território.',
    titulo: p => p.nome || 'Sítio arqueológico', info: p => [['Código IPHAN', p.codigo], ['Natureza', p.natureza], ['Classificação', p.classificacao], ['Síntese', p.sintese], ['Cadastro', p.data]] },

  // ---------------- águas
  { id: 'agua', grupo: 'agua', nome: 'Massas d’água', sub: 'rios e lagos', arquivo: 'data/massa_dagua.geojson', tipo: 'fill', on: true,
    cor: '#2f8fae', opac: 0.55, linha: '#7fd0e6', sw: { cor: '#2f8fae' }, info: () => [['Fonte', 'ANA — base hidrográfica']] },
  // ---------------- infraestrutura
  { id: 'rodovia', grupo: 'infra', nome: 'Rodovias', sub: 'BR-163, BR-230 e estaduais', arquivo: 'data/rodovia.geojson', tipo: 'line', on: true,
    corExpr: ['match', ['get', 'revestimento'], 'Pavimentado', '#e8505f', '#f08f98'], largura: ['interpolate', ['linear'], ['zoom'], 6, 0.8, 11, 2.4], sw: { cor: '#e8505f', forma: 'line' },
    legenda: [['#e8505f', 'Pavimentada'], ['#f08f98', 'Não pavimentada / outras']],
    titulo: p => p.sigla || 'Rodovia', info: p => [['Jurisdição', p.jurisdicao], ['Revestimento', p.revestimento], ['Situação', p.situacao]] },
  { id: 'portos', grupo: 'infra', nome: 'Portos e terminais', sub: '17 instalações', arquivo: 'data/portos.geojson', tipo: 'circle', on: true,
    cor: '#e0604a', raio: 6, sw: { cor: '#e0604a', forma: 'dot' },
    titulo: p => 'Porto — ' + p.Nome, info: p => [['UF', p.Unidade_Fe], ['Rio', p.Local]] },

  // ---------------- desmatamento
  { id: 'focos_inpe', grupo: 'fogo', nome: 'Focos recentes · últimas 48 h', sub: 'INPE · todos os satélites · atualiza a cada 10 min', arquivo: 'focos-inpe-ao-vivo', tipo: 'calor', on: true, ao_vivo: true, atualizar_min: 10, circMin: 24, calorOpac: 0.85,
    calorPeso: ['step', ['get', 'horas'], 1, 3, 0.7, 12, 0.45, 24, 0.25], calorIntensidade: ['interpolate', ['linear'], ['zoom'], 5, 0.3, 8, 0.7, 11, 1.4, 14, 2.2], calorRaio: ['interpolate', ['linear'], ['zoom'], 5, 4, 7, 7, 9, 12, 11, 20, 14, 34],
    calorCores: ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(255,255,200,0)', 0.08, 'rgba(255,236,150,0.55)', 0.25, 'rgba(255,190,60,0.8)', 0.45, 'rgba(255,128,20,0.88)', 0.65, 'rgba(235,60,10,0.92)', 0.85, 'rgba(190,20,10,0.95)', 1, 'rgba(110,0,0,1)'],
    corExpr: ['step', ['get', 'horas'], '#ff0033', 3, '#ff5a00', 12, '#ffa200', 24, '#ffe08a'],
    sw: { cor: '#ff0033', forma: 'dot' },
    legenda: [['#ffe896', 'Poucos focos'], ['#ff9a28', 'Concentração média'], ['#d4200c', 'Muitos focos'], ['#6e0000', 'Concentração muito alta']],
    desc: 'Focos de queimada das últimas 48 horas no recorte, do Programa Queimadas do INPE, com todos os satélites que o INPE usa — inclusive o geoestacionário GOES-19, que passa a cada 10 minutos, e os polares NOAA-20/21, Aqua, Terra e MetOp. É a camada mais atualizada: os arquivos do INPE saem a cada 10 minutos e o mapa busca os novos sozinho. Um mesmo fogo pode aparecer várias vezes, detectado por satélites diferentes. A contagem no cartão destaca os focos dentro do território Borari de Alter do Chão, da Resex Tapajós-Arapiuns, da Flona do Tapajós e das terras indígenas.',
    titulo: p => 'Foco de queimada · ' + (p.quando || ''),
    info: p => [['Detectado', p.quando], ['Há', p.horas != null ? (p.horas < 1 ? 'menos de 1 hora' : p.horas + ' horas') : ''], ['Satélite', p.satelite], ['Território', p.territorio], ['Fonte', 'INPE · Programa Queimadas (focos a cada 10 min)']] },
  { id: 'focos_30d', grupo: 'fogo', nome: 'Focos de queimada · últimos 30 dias', sub: 'INPE · VIIRS e MODIS · atualizado a cada 6 horas', arquivo: 'data/focos_30d.geojson', tipo: 'calor', on: true, ao_vivo: true, atualizar_min: 60, circMin: 24, calorOpac: 0.75,
    calorPeso: ['interpolate', ['linear'], ['get', 'n'], 1, 0.3, 5, 0.7, 20, 1], calorIntensidade: ['interpolate', ['linear'], ['zoom'], 5, 0.25, 8, 0.6, 11, 1.2, 14, 2], calorRaio: ['interpolate', ['linear'], ['zoom'], 5, 3, 7, 6, 9, 11, 11, 18, 14, 30],
    calorCores: ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(255,255,200,0)', 0.08, 'rgba(255,236,150,0.55)', 0.25, 'rgba(255,190,60,0.8)', 0.45, 'rgba(255,128,20,0.88)', 0.65, 'rgba(235,60,10,0.92)', 0.85, 'rgba(190,20,10,0.95)', 1, 'rgba(110,0,0,1)'],
    corExpr: ['step', ['get', 'ha_dias'], '#ff2a00', 2, '#ff8c1a', 7, '#ffc04d', 15, '#ffe9a8'],
    sw: { cor: '#ff5a1a', forma: 'dot' },
    legenda: [['#ffe896', 'Poucos focos'], ['#ff9a28', 'Concentração média'], ['#d4200c', 'Muitos focos'], ['#6e0000', 'Concentração muito alta']],
    desc: 'Onde houve fogo no último mês, segundo o Programa Queimadas do INPE (satélites VIIRS e MODIS, de melhor resolução). As detecções foram agrupadas em células de ~2,8 km: cada ponto mostra quantas vezes o fogo foi detectado ali, em quantos dias diferentes e quando foi a última vez. O mapa de calor mostra onde o fogo se concentrou no mês (quanto mais escuro, mais detecções). O arquivo é refeito sozinho a cada 6 horas no GitHub.',
    titulo: p => (p.municipio ? p.municipio + ' · ' : '') + p.n + (p.n > 1 ? ' detecções' : ' detecção'),
    info: p => { const u = p.ultimo ? new Date(p.ultimo.replace(' ', 'T') + 'Z') : null;
      return [['Última detecção', u ? u.toLocaleString('pt-BR', { timeZone: 'America/Santarem', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' (hora local)' : ''], ['Detecções no mês', p.n], ['Dias com fogo', p.dias], ['Município', p.municipio], ['Dias sem chuva', p.dias_sem_chuva], ['Risco de fogo (INPE)', p.risco ? Math.round(p.risco * 100) + '%' : ''], ['Fonte', 'INPE · Programa Queimadas · células de ~2,8 km']]; } },
  { id: 'desm_acum', grupo: 'desm', nome: 'Desmatamento acumulado', sub: 'PRODES/INPE · até 2025', arquivo: 'data/desmatamento_acumulado.geojson', tipo: 'fill', on: true,
    cor: '#9a9a9a', opac: 0.7, sw: { cor: '#9a9a9a' },
    legenda: [['#9a9a9a', 'Área desmatada até 2025']],
    desc: 'Toda a floresta suprimida por corte raso no recorte, segundo o PRODES/INPE: a máscara histórica até 2007 somada aos incrementos anuais de 2008 a 2025. Para leveza, o mapa exibe polígonos a partir de 20 ha (40 ha na máscara histórica); as estatísticas consideram todos os polígonos.',
    titulo: p => p.y <= 2007 ? 'Desmatamento até 2007' : 'Desmatamento ' + p.y, info: p => [['Período', p.y <= 2007 ? 'até 2007' : 'PRODES ' + p.y], ['Área', (p.a * 100).toFixed(1) + ' ha'], ['Fonte', 'PRODES/INPE']] }
];

/* ---- dados ao vivo: focos de calor VIIRS (NASA FIRMS via Esri Living Atlas) */
CD.LOADERS = CD.LOADERS || {};
CD.LOADERS.focos = async function () {
  const base = 'https://services9.arcgis.com/RHVPKKiFTONKtxq3/arcgis/rest/services/Satellite_VIIRS_Thermal_Hotspots_and_Fire_Activity/FeatureServer/0/query';
  const b = [-58.08, -5.44, -52.39, -0.83];
  const sat = { N: 'Suomi-NPP', N20: 'NOAA-20', N21: 'NOAA-21' }, conf = { low: 'baixa', nominal: 'nominal', high: 'alta', l: 'baixa', n: 'nominal', h: 'alta' };
  const feats = []; let off = 0;
  for (let k = 0; k < 10; k++) {
    const q = new URLSearchParams({ where: '1=1', geometry: b.join(','), geometryType: 'esriGeometryEnvelope', inSR: '4326', spatialRel: 'esriSpatialRelIntersects',
      outFields: 'acq_time,hours_old,satellite,confidence,frp,daynight', returnGeometry: 'true', outSR: '4326', geometryPrecision: '4',
      resultOffset: String(off), resultRecordCount: '16000', orderByFields: 'OBJECTID', f: 'geojson' });
    const r = await fetch(base + '?' + q); if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(); const fs = j.features || [];
    fs.forEach(f => { const p = f.properties || {}; const t = p.acq_time ? new Date(p.acq_time) : null;
      f.properties = { horas: p.hours_old != null ? Math.round(p.hours_old) : null, quando: t ? t.toLocaleString('pt-BR', { timeZone: 'America/Santarem', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' (hora local)' : '',
        satelite: sat[p.satellite] || p.satellite || '', confianca: conf[(p.confidence || '').toLowerCase()] || p.confidence || '', frp: p.frp != null ? Math.round(p.frp * 10) / 10 : null,
        periodo: p.daynight === 'D' ? 'dia' : p.daynight === 'N' ? 'noite' : '' }; feats.push(f); });
    if (!(j.properties && j.properties.exceededTransferLimit) && fs.length < 16000) break;
    off += fs.length;
  }
  const h24 = feats.filter(f => f.properties.horas != null && f.properties.horas < 24).length;
  return { fc: { type: 'FeatureCollection', features: feats }, resumo: `${feats.length.toLocaleString('pt-BR')} focos em 7 dias · ${h24.toLocaleString('pt-BR')} nas últimas 24 h` };
};

/* ---- focos do INPE (arquivos de 10 em 10 minutos), com cache por arquivo */
CD.LOADERS.focos_inpe = async function (d) {
  const base = 'https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/10min/';
  const B = [-58.08, -5.44, -52.39, -0.83], H = 48, agora = Date.now();
  d._cache = d._cache || {};
  const idx = await (await fetch(base, { cache: 'no-store' })).text();
  const nomes = [...idx.matchAll(/href="(focos_10min_(\d{8})_(\d{4})\.csv)"/g)].map(m => ({ f: m[1], t: Date.UTC(+m[2].slice(0, 4), +m[2].slice(4, 6) - 1, +m[2].slice(6, 8), +m[3].slice(0, 2), +m[3].slice(2, 4)) }))
    .filter(o => agora - o.t <= (H + 1) * 3600e3);
  const vivos = new Set(nomes.map(o => o.f)); Object.keys(d._cache).forEach(k => { if (!vivos.has(k)) delete d._cache[k]; });
  const falta = nomes.filter(o => !d._cache[o.f]);
  for (let i = 0; i < falta.length; i += 24) await Promise.all(falta.slice(i, i + 24).map(async o => {
    try { const t = await (await fetch(base + o.f)).text(); const pts = [];
      t.trim().split('\n').slice(1).forEach(l => { const c = l.split(','); const lat = +c[0], lon = +c[1];
        if (lon >= B[0] && lon <= B[2] && lat >= B[1] && lat <= B[3]) pts.push([lon, lat, (c[2] || '').trim(), (c[3] || '').trim()]); });
      d._cache[o.f] = pts; } catch (e) { }
  }));
  // territórios para a contagem (carregados uma vez)
  if (!d._terr) { const ld = async u => { try { return (await (await fetch(u)).json()).features; } catch (e) { return []; } };
    const [uc, ti, bor] = await Promise.all([ld('data/icmbio.geojson'), ld('data/terras_indigenas.geojson'), ld('data/borari_limites.geojson')]);
    d._terr = [...bor.filter(f => f.properties.tipo === 'auto').map(f => ['TI Borari de Alter do Chão (autodemarcação)', f.geometry]),
      ...uc.filter(f => /Arapiuns|Floresta Nacional Do Tapaj/i.test(f.properties.nome)).map(f => [/Arapiuns/.test(f.properties.nome) ? 'Resex Tapajós-Arapiuns' : 'Flona do Tapajós', f.geometry]),
      ...ti.map(f => [f.properties.nome, f.geometry])];
    d._terr.forEach(t => { let a = 180, b = 90, c = -180, e = -90; (t[1].type === 'Polygon' ? [t[1].coordinates] : t[1].coordinates).forEach(p => p[0].forEach(([x, y]) => { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); e = Math.max(e, y); })); t[2] = [a, b, c, e]; }); }
  const pip = (x, y, g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some(poly => { let ins = false;
    poly.forEach((r, k) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } if (k === 0) ins = c; else if (c) ins = false; }); return ins; });
  const fmt = t => t.toLocaleString('pt-BR', { timeZone: 'America/Santarem', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' (hora local)';
  const feats = [], cont = {};
  Object.values(d._cache).forEach(pts => pts.forEach(([x, y, sat, dt]) => {
    const t = new Date(dt.replace(' ', 'T') + 'Z'); const h = (agora - t) / 3600e3; if (!(h <= H)) return;
    const terr = d._terr.find(([, g, bb]) => x >= bb[0] && x <= bb[2] && y >= bb[1] && y <= bb[3] && pip(x, y, g)); const tn = terr ? terr[0] : '';
    if (tn && h < 24) cont[tn] = (cont[tn] || 0) + 1;
    feats.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [x, y] }, properties: { horas: Math.round(h * 10) / 10, quando: fmt(t), satelite: sat, territorio: tn } });
  }));
  feats.sort((a, b) => b.properties.horas - a.properties.horas); // os mais novos desenhados por cima
  const h24 = feats.filter(f => f.properties.horas < 24).length, h3 = feats.filter(f => f.properties.horas < 3).length;
  const destaque = ['TI Borari de Alter do Chão (autodemarcação)', 'Resex Tapajós-Arapiuns', 'Flona do Tapajós'].map(k => `${k.replace(' (autodemarcação)', '')}: ${cont[k] || 0}`).join(' · ');
  return { fc: { type: 'FeatureCollection', features: feats },
    resumo: `${h3.toLocaleString('pt-BR')} focos nas últimas 3 h · ${h24.toLocaleString('pt-BR')} em 24 h (${destaque})` };
};

/* ---- focos dos últimos 30 dias: arquivo gerado pelo GitHub Actions (scripts/focos_30d.py) */
CD.LOADERS.focos_30d = async function () {
  const r = await fetch('data/focos_30d.geojson', { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json(); const n = j.deteccoes || 0;
  const g = j.gerado && /UTC/.test(j.gerado) ? new Date(j.gerado.replace(' UTC', 'Z').replace(' ', 'T')).toLocaleString('pt-BR', { timeZone: 'America/Santarem', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  return { fc: j, resumo: j.features.length ? `${n.toLocaleString('pt-BR')} detecções em ${j.features.length.toLocaleString('pt-BR')} lugares · dados de ${g}` : 'aguardando a primeira atualização automática' };
};
