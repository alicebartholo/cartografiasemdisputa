"""Focos de queimada dos últimos 30 dias no recorte da pesquisa (INPE).

Baixa os arquivos diários do Programa Queimadas do INPE, filtra o recorte do
geoportal, agrega as detecções em células de ~2,8 km e grava
data/focos_30d.geojson. Roda sozinho pelo GitHub Actions
(.github/workflows/focos.yml); também pode ser rodado à mão:

    python scripts/focos_30d.py
"""
import csv, io, json, re, sys, urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone

BASE = 'https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/diario/Brasil/'
BBOX = (-58.08, -5.44, -52.39, -0.83)          # mesmo recorte das camadas do site
DIAS = 30
CEL = 0.025                                      # ~2,8 km
# satélites polares de melhor resolução (VIIRS e MODIS); os geoestacionários
# (GOES, MSG) e o AVHRR (METOP) repetem os mesmos fogos com pixel grosseiro
SATS = re.compile(r'^(NOAA-20|NOAA-21|NPP|AQUA|TERRA)', re.I)
SAIDA = 'data/focos_30d.geojson'


def baixar(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'cartografiasemdisputa (geoportal academico)'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read().decode('utf-8', 'replace')


def main():
    agora = datetime.now(timezone.utc)
    lista = re.findall(r'href="(focos_diario_br_(\d{8})\.csv)"', baixar(BASE))
    inicio = (agora - timedelta(days=DIAS)).strftime('%Y%m%d')
    arquivos = sorted({(d, f) for f, d in lista if d >= inicio})
    if not arquivos:
        sys.exit('nenhum arquivo diário encontrado')
    cel = defaultdict(lambda: {'n': 0, 'x': 0.0, 'y': 0.0, 'dias': set(), 'ult': '', 'mun': Counter(), 'sats': Counter(), 'semchuva': None, 'risco': 0.0})
    por_dia = Counter()
    for d, f in arquivos:
        try:
            texto = baixar(BASE + f)
        except Exception as e:  # um dia faltando não derruba o resto
            print('falhou', f, e, file=sys.stderr)
            continue
        for r in csv.DictReader(io.StringIO(texto)):
            try:
                lat, lon = float(r['lat']), float(r['lon'])
            except (KeyError, ValueError):
                continue
            if not (BBOX[0] <= lon <= BBOX[2] and BBOX[1] <= lat <= BBOX[3]):
                continue
            sat = (r.get('satelite') or '').strip()
            if not SATS.match(sat):
                continue
            quando = (r.get('data_hora_gmt') or '').strip()[:16]
            k = (int(lon // CEL), int(lat // CEL))
            c = cel[k]
            c['n'] += 1; c['x'] += lon; c['y'] += lat
            c['dias'].add(quando[:10]); c['sats'][sat] += 1
            if r.get('municipio'):
                c['mun'][r['municipio'].strip().title()] += 1
            if quando > c['ult']:
                c['ult'] = quando
                try: c['semchuva'] = int(float(r.get('numero_dias_sem_chuva') or 'nan'))
                except ValueError: pass
            try: c['risco'] = max(c['risco'], float(r.get('risco_fogo') or 0))
            except ValueError: pass
            por_dia[quando[:10]] += 1
    feats = []
    for c in cel.values():
        ult = datetime.strptime(c['ult'], '%Y-%m-%d %H:%M').replace(tzinfo=timezone.utc)
        feats.append({'type': 'Feature',
                      'geometry': {'type': 'Point', 'coordinates': [round(c['x'] / c['n'], 4), round(c['y'] / c['n'], 4)]},
                      'properties': {'n': c['n'], 'dias': len(c['dias']), 'ultimo': c['ult'],
                                     'ha_dias': round((agora - ult).total_seconds() / 86400, 1),
                                     'municipio': c['mun'].most_common(1)[0][0] if c['mun'] else '',
                                     'dias_sem_chuva': c['semchuva'] if c['semchuva'] is not None and c['semchuva'] >= 0 else None,
                                     'risco': round(c['risco'], 2)}})
    feats.sort(key=lambda f: -f['properties']['ha_dias'])   # mais recentes por cima
    out = {'type': 'FeatureCollection',
           'gerado': agora.strftime('%Y-%m-%d %H:%M UTC'),
           'periodo': [arquivos[0][0], arquivos[-1][0]],
           'deteccoes': sum(por_dia.values()),
           'por_dia': dict(sorted(por_dia.items())),
           'fonte': 'INPE - Programa Queimadas (focos diários; satélites VIIRS e MODIS)',
           'features': feats}
    with open(SAIDA, 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))
    print(f'{len(feats)} células, {out["deteccoes"]} detecções, {out["periodo"]}')


if __name__ == '__main__':
    main()
