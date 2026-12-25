"""Optional local comparison of PVSC dwelling points with CBRM building outlines."""
from collections import Counter, defaultdict
from datetime import datetime, timezone
import hashlib
import json
import sys
from urllib.request import urlopen

from catalog import LOCAL

BASE = 'https://www.thedatazone.ca/resource/'
HOMES = BASE + 'a859-xvcs.json?%24where=upper%28address_city%29%3D%27SYDNEY%27&%24limit=20000'
SHAPES = BASE + 'sb2f-wrrc.geojson?%24where=within_box%28the_geom%2C46.20%2C-60.27%2C46.08%2C-60.10%29&%24limit=50000'
OUTPUT = LOCAL / 'comparison.json'


def inside(x, y, ring):
    hit = False
    a, b = ring[-1][:2]
    for p in ring:
        c, d = p[:2]
        if (b > y) != (d > y) and x < (c-a)*(y-b)/(d-b)+a:
            hit = not hit
        a, b = c, d
    return hit


def covers(x, y, polygon):
    return inside(x, y, polygon[0]) and not any(inside(x, y, r) for r in polygon[1:])


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()[:20]


def compare(homes, features):
    grid = defaultdict(list)
    for f in features:
        g = f['geometry']
        if not g or g['type'] not in ('Polygon', 'MultiPolygon'):
            raise ValueError('Missing polygon geometry')
        polygons = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        for poly in polygons:
            xs, ys = zip(*(p[:2] for p in poly[0]))
            for i in range(int(min(xs)*1000), int(max(xs)*1000)+1):
                for j in range(int(min(ys)*1000), int(max(ys)*1000)+1):
                    grid[i,j].append((poly, f['properties'].get('gen_class')))
    results = []
    for home in homes:
        address = ' '.join(home[k] for k in ('address_num','address_street','address_suffix') if home.get(k))
        year = int(home['year_built']) if home.get('year_built') else None
        item = dict(account=home['aan'], address=address, year=year, style=home.get('style'),
                    point=None, match='No coordinates', outlines=[])
        if home.get('x_coord') and home.get('y_coord'):
            x, y = float(home['x_coord']), float(home['y_coord'])
            item['point'] = [x,y]
            outlines = item['outlines']
            for poly, use in grid[int(x*1000), int(y*1000)]:
                if covers(x,y,poly):
                    outlines.append(dict(shape=digest(poly), use=use, rings=poly))
            item['match'] = ('No overlap' if not outlines else 'Multiple' if len(outlines)>1
                             else 'Residential overlap' if outlines[0]['use']=='Residential'
                             else 'Check use')
        results.append(item)
    counts = Counter(o['shape'] for h in results for o in h['outlines'])
    for h in results:
        if any(counts[o['shape']] > 1 for o in h['outlines']):
            h['match'] = 'Shared outline'
    return results


def build(download=False):
    LOCAL.mkdir(parents=True, exist_ok=True)
    def read(name, url):
        if download:
            with urlopen(url, timeout=120) as request:
                return request.read()
        return (LOCAL / name).read_bytes()
    raw = read('homes.json', HOMES)
    geo = read('footprints.geojson', SHAPES)
    homes = json.loads(raw)
    shapes = json.loads(geo)['features']
    if not 0 < len(homes) < 20000 or not 0 < len(shapes) < 50000:
        raise ValueError('Unexpected or truncated source. Check query limits before replacing data.')
    if any(h['address_city'].upper() != 'SYDNEY' for h in homes):
        raise ValueError('Unexpected locality')
    results = compare(homes, shapes)
    candidates = [h for h in results if h['year'] and h['year'] <= 1950]
    if not candidates or not any(h['outlines'] for h in candidates):
        raise ValueError('No candidate intersections. Check schemas.')
    snapshot = dict(built=datetime.now(timezone.utc).isoformat(), sources=[
        dict(url=url, sha256=hashlib.sha256(content).hexdigest(), count=n)
        for url,content,n in [(HOMES,raw,len(homes)),(SHAPES,geo,len(shapes))]], rows=results)
    temp = OUTPUT.with_suffix('.tmp')
    temp.write_text(json.dumps(snapshot, separators=(',',':')), encoding='utf8')
    temp.replace(OUTPUT)
    print(len(homes), 'records,', len(shapes), 'outlines,', len(candidates), 'dated through 1950')
    print(Counter(h['match'] for h in candidates))
    print('Victoria Rd through 1912', Counter(h['match'] for h in candidates
          if h['address'].endswith('VICTORIA RD') and h['year'] <= 1912))


if __name__ == '__main__':
    if sys.argv[1:] not in (['--download'], ['--cached']):
        raise SystemExit('Use --download for public sources or --cached for existing raw files.')
    build(sys.argv[1] == '--download')
