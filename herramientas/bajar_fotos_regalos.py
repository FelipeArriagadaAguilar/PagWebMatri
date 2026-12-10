"""Descarga desde Wikimedia Commons (licencias libres) una foto por regalo de la lista de invitalo.

Uso: python herramientas/bajar_fotos_regalos.py <carpeta_salida>
Guarda <clave>.jpg (640 px de ancho) y creditos.txt con el archivo de origen de cada foto.
Las fotos que ya existen en la carpeta no se vuelven a bajar.
"""
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

UA = {'User-Agent': 'WeddingGiftListBuilder/1.0 (personal, non-commercial)'}

# clave: (búsqueda en Commons, índice elegido, resultados pedidos, ancho mínimo del original)
# El índice cuenta solo las fotos horizontales (y del ancho mínimo) en el orden en que Commons las devuelve.
FOTOS = {
    'Ramen': ('shoyu ramen', 0, 30, 1200),
    'Akihabara': ('Akihabara', 0, 10, 0),
    'Desayuno': ('Japanese breakfast ryokan', 2, 8, 0),
    'Matcha': ('Japanese tea ceremony matcha', 1, 8, 0),
    'Templos': ('Fushimi Inari torii path', 0, 8, 0),
    'Omakase': ('nigiri sushi', 6, 30, 1200),
    'Cerezos': ('hanami picnic cherry blossoms', 0, 8, 0),
    'Karaoke': ('Golden Gai Shinjuku night', 0, 8, 0),
    'TrenBala': ('Shinkansen Mount Fuji', 3, 8, 0),
    'Kimono': ('women in kimono Kyoto', 3, 30, 1200),
    'CenaTokio': ('Tokyo night skyline from above', 2, 8, 0),
    'Onsen': ('onsen ryokan', 2, 10, 0),
    'Fuji': ('Mount Fuji Lake Kawaguchi', 0, 8, 0),
    'Skyline': ('Tokyo skyline Tokyo Tower night', 3, 8, 0),
    'Kaiseki': ('kaiseki ryori', 0, 30, 1200),
    'Miyajima': ('Itsukushima torii sunset', 1, 30, 1200),
    'Sumo': ('sumo tournament Osaka', 0, 30, 1200),
    'Bambu': ('Arashiyama bamboo incategory:"Quality images"', 3, 20, 0),
    'teamLab': ('teamLab Planets', 0, 8, 0),
    'StreetFood': ('Dotonbori street food Osaka', 0, 8, 0),
    'DisneySea': ('Tokyo DisneySea', 1, 8, 0),
    'Tsukiji': ('Tsukiji market', 1, 10, 0),
    'Hakone': ('Lake Ashi pirate ship Hakone', 1, 8, 0),
    'Bahia': ('Rainbow Bridge Tokyo night', 0, 8, 0),
    'USJ': ('Universal Studios Japan', 1, 8, 0),
    'Nara': ('Nara deer Todaiji', 1, 8, 0),
    'JRPass': ('Kyoto Station Shinkansen platform', 2, 8, 0),
    'Himeji': ('Himeji Castle', 2, 30, 1200),
    'Kenrokuen': ('Kenrokuen garden', 2, 30, 1200),
    'Machiya': ('Kyoto machiya', 2, 30, 1200),
    # Regalos de $80.000 a $150.000 más elegantes (dic-2026)
    'ShibuyaSky': ('Shibuya Sky observation deck', 4, 30, 1200),
    'Jazz': ('jazz bar Tokyo', 0, 30, 1200),
    'Sake': ('sake barrels', 2, 30, 1200),
    'TeaRoom': ('Japanese tea ceremony room', 2, 30, 1200),
    'Rickshaw': ('rickshaw Kyoto', 2, 30, 1200),
    'Ostras': ('Miyajima oysters grilled', 0, 30, 1200),
    'Whisky': ('Japanese whisky bar', 0, 30, 1200),
    'Wagyu': ('wagyu yakiniku', 3, 30, 1200),
    # Regalos ajustados a experiencias y tours reales (6-dic-2026)
    'Hozugawa': ('Hozugawa river boat ride', 0, 30, 1200),
    'Sannenzaka': ('Sannenzaka Kyoto', 0, 30, 1200),
    'ClaseRamen': ('Japanese cooking class', 4, 30, 1200),
    'BiciKioto': ('Kyoto bicycle', 10, 40, 1200),
    'Karts': ('street kart Tokyo', 0, 30, 0),
    'Ceramica': ('Japanese pottery workshop wheel', 0, 30, 1200),
    'Kabuki': ('Kabuki-za theatre', 5, 40, 1200),
    'Shirakawago': ('Shirakawa-go gassho', 2, 40, 1200),
    'Koyasan': ('shojin ryori', 4, 40, 1000),
    'Monos': ('Jigokudani snow monkey', 1, 40, 1200),
    # Regalos de $120.000 y $130.000 a lo largo de la ruta (9-dic-2026)
    'Asakusa': ('Asakusa Sensoji', 8, 40, 1200),
    'PanDeOro': ('Kanazawa gold leaf', 1, 40, 1200),
    'Hiroshima': ('Atomic Bomb Dome Hiroshima', 3, 40, 1200),
    'Romancecar': ('Odakyu Romancecar', 11, 40, 1200),
    'Hanami': ('Chidorigafuchi cherry blossoms', 9, 40, 1200),
    'Pontocho': ('Pontocho Kyoto night', 8, 40, 1200),
}


def abrir(url):
    """GET con reintentos: Commons responde 429 si se le consulta muy seguido."""
    for intento in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30)
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(10 * (intento + 1))
    raise RuntimeError(f'Commons sigue respondiendo 429: {url}')


def candidatos(query, limit, min_width):
    params = {
        'action': 'query', 'format': 'json', 'generator': 'search', 'gsrnamespace': 6,
        'gsrlimit': limit, 'gsrsearch': f'{query} filetype:bitmap', 'prop': 'imageinfo',
        'iiprop': 'url|size|mime', 'iiurlwidth': 640,
    }
    url = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(params)
    with abrir(url) as r:
        data = json.load(r)
    pages = sorted(data.get('query', {}).get('pages', {}).values(), key=lambda p: p['index'])
    return [p for p in pages if p.get('imageinfo')
            and p['imageinfo'][0]['mime'] in ('image/jpeg', 'image/png')
            and p['imageinfo'][0]['width'] >= p['imageinfo'][0]['height']
            and p['imageinfo'][0]['width'] >= min_width]


def main(out):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    previos = {}
    archivo_creditos = out / 'creditos.txt'
    if archivo_creditos.exists():
        for linea in archivo_creditos.read_text(encoding='utf-8').splitlines():
            previos[linea.split('\t', 1)[0]] = linea
    creditos = []
    for clave, (q, idx, limit, min_width) in FOTOS.items():
        if (out / f'{clave}.jpg').exists() and clave in previos:
            creditos.append(previos[clave])
            continue
        c = candidatos(q, limit, min_width)[idx]
        info = c['imageinfo'][0]
        destino = out / f'{clave}.jpg'
        if not destino.exists():
            time.sleep(2)
            with abrir(info['thumburl']) as r:
                destino.write_bytes(r.read())
        creditos.append(f'{clave}\t{c["title"]}\t{info["descriptionurl"]}')
        time.sleep(2)
    (out / 'creditos.txt').write_text('\n'.join(creditos), encoding='utf-8')
    print(f'{len(creditos)} fotos en {out}')


if __name__ == '__main__':
    main(sys.argv[1])
