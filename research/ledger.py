"""Append-only local decisions. Every edit is a new revision, including restores."""
from contextlib import closing
import json
import sqlite3

from catalog import AREAS, HERE, STATES

EMPTY = dict(tags='', notes='', question='', owner='', progress='Open', marks=[], links=[],
             camera=None, subject=None, bearing='', evidence=[])
FIELDS = {*EMPTY, 'status', 'areas'}


class Conflict(Exception):
    pass


def coordinate(p, geographic=False):
    return (isinstance(p, list) and len(p) == 2 and all(type(n) in (float,int) for n in p)
            and ((-180 <= p[0] <= 180 and -90 <= p[1] <= 90) if geographic
                 else all(0 <= n <= 1 for n in p)))


def validate(key, row, all_rows):
    def check(ok):
        if not ok:
            raise ValueError('Invalid observation or link for ' + key)
    if "geometry" in row:
        validate_geometry(row["geometry"])
    check(set(row)-{"geometry","objects","checks"}==FIELDS and row['status'] in STATES and isinstance(row['areas'],list)
          and row['areas'] and set(row['areas']) <= set(AREAS))
    for f in ['tags','notes','question','owner','bearing']:
        check(isinstance(row[f],str))
    check(row['progress'] in ('Open','Assigned','Resolved'))
    for f in ['camera','subject']:
        check(row[f] is None or coordinate(row[f],True))
    for f in ['marks','links','evidence']:
        check(isinstance(row[f],list))
    ids = set()
    for mid,kind,label,points in row['marks']:
        check(isinstance(mid,str) and mid and mid not in ids and isinstance(label,str) and label.strip())
        check(kind in ('point','line','arrow','polygon') and isinstance(points,list))
        check(len(points)>=3 if kind=='polygon' else len(points)>=2 if kind=='line' else len(points)==(1 if kind=='point' else 2))
        check(all(coordinate(p) for p in points))
        ids.add(mid)
    checks = row.get('checks', {})
    check(isinstance(checks,dict))
    for mid,decision in checks.items():
        check(mid in ids and isinstance(decision,dict) and set(decision)=={'state','note'})
        check(decision['state'] in ('Pending','Confirmed','Rejected'))
        check(isinstance(decision['note'],str))
        check(decision['state']=='Pending' or decision['note'].strip())
    bound = set()
    for obj in row.get('geometry',{}).get('items',[]):
        if 'sourceMark' in obj:
            mid = obj['sourceMark']
            check(isinstance(mid,str) and mid not in bound and obj['kind']=='control')
            check(checks.get(mid,{}).get('state')=='Confirmed')
            check(any(m[0]==mid and m[1]=='point' and m[3][0]==obj['photo'] for m in row['marks']))
            bound.add(mid)
    seen = set()
    check(isinstance(row.get('objects', []),list))
    for obj in row.get('objects', []):
        check(isinstance(obj,dict) and set(obj)=={'id','name','mark','confidence','note','citation'})
        check(all(isinstance(v,str) for v in obj.values()))
        check(all(obj[f].strip() for f in ('id','name','note')))
        check(obj['mark'] in ids and obj['confidence'] in ('Possible','Likely','Verified','Rejected'))
        pair = (obj['id'],obj['mark'])
        check(pair not in seen)
        seen.add(pair)
    for start,target,end,confidence,note in row['links']:
        check(start=='' or start in ids)
        check(target in all_rows and target!=key and confidence in ('Compare','Likely','Verified','Rejected'))
        check(end=='' or any(m[0]==end for m in all_rows[target]['marks']))
        check(isinstance(note,str) and note.strip())
    for building, observation, basis in row['evidence']:
        check(observation in ('Possible','Visible','Absent in clear view','Replaced','Unclear'))
        check(all(isinstance(x,str) and x.strip() for x in [building,basis]))


def check_names(rows):
    names = {}
    for r in rows.values():
        for obj in r.get('objects', []):
            if names.setdefault(obj['id'],obj['name']) != obj['name']:
                raise ValueError('Conflicting names for one object')


class Ledger:
    def __init__(self, items, path):
        self.path = path
        pilots = json.loads((HERE / 'pilots.json').read_text(encoding='utf8'))
        self.defaults = {k: dict(EMPTY, status=r['status'], areas=r['areas']) | pilots.get(k,{})
                         for k,r in items.items()}
        if not pilots.keys() <= items.keys():
            raise ValueError('Unknown pilot image')
        with closing(sqlite3.connect(path)) as db:
            db.execute('''CREATE TABLE IF NOT EXISTS history (
                rev INTEGER PRIMARY KEY, source TEXT, saved TEXT DEFAULT CURRENT_TIMESTAMP,
                body TEXT NOT NULL)''')
            db.execute('CREATE INDEX IF NOT EXISTS by_source ON history(source,rev)')
            db.commit()
            rows,_ = self.read(db)
            for k,r in rows.items():
                validate(k,r,rows)
            check_names(rows)

    def read(self, db):
        rows = self.defaults.copy()
        revisions = dict.fromkeys(rows,0)
        for k,rev,body in db.execute('SELECT source,max(rev),body FROM history GROUP BY source'):
            if k not in rows:
                raise ValueError('Review file refers to missing image ' + k)
            rows[k],revisions[k] = json.loads(body),rev
        return rows,revisions

    def snapshot(self):
        with closing(sqlite3.connect(self.path)) as db:
            rows,revs = self.read(db)
            return dict(rows=rows,revisions=revs)

    def history(self,key):
        with closing(sqlite3.connect(self.path)) as db:
            return [dict(rev=n,saved=t,row=json.loads(body)) for n,t,body in db.execute(
                'SELECT rev,saved,body FROM history WHERE source=? ORDER BY rev DESC',(key,))] + [
                dict(rev=0,saved='Initial screening',row=self.defaults[key])]

    def save(self,key,rev,row):
        return self.save_many([dict(key=key, rev=rev, row=row)])[key]

    def save_many(self, edits):
        # A newly drawn reference and a link to it must survive or fail together.
        if not isinstance(edits, list) or not edits:
            raise ValueError('Empty save')
        with closing(sqlite3.connect(self.path)) as db, db:
            db.execute('BEGIN IMMEDIATE')
            rows,revs = self.read(db)
            changed = {}
            for edit in edits:
                key = edit['key']
                if key in changed or key not in rows:
                    raise ValueError('Invalid source')
                if revs[key] != edit['rev']:
                    raise Conflict('Newer changes exist for ' + key + '. Reload before editing.')
                rows[key] = changed[key] = edit['row']
            for key in changed:
                validate(key, rows[key], rows)
            check_names(rows)
            for k,r in rows.items():
                if k not in changed and any(link[1] in changed for link in r['links']):
                    try:
                        validate(k,r,rows)
                    except ValueError:
                        raise Conflict('Remove the incoming link from ' + k + ' before deleting this mark.')
            return {k: db.execute('INSERT INTO history(source,body) VALUES (?,?)',
                                  (k,json.dumps(row,allow_nan=False))).lastrowid
                    for k,row in changed.items()}


def validate_geometry(data):
    """Optional versioned research layer. Old reviews have no geometry key."""
    def require(ok):
        if not ok:
            raise ValueError('Invalid geometry')

    require(isinstance(data, dict) and set(data) == {'version', 'camera', 'items'} and data['version'] == 1)
    c = data['camera']
    require(isinstance(c, dict) and set(c) == {'point', 'bearing', 'fov', 'height', 'pitch', 'roll'})
    require(c['point'] is None or coordinate(c['point'], True))
    for name, lo, hi in [('bearing', 0, 360), ('fov', 1, 179), ('height', 0, 30000),
                         ('pitch', -90, 90), ('roll', -180, 180)]:
        v = c[name]
        if name in ('height', 'pitch', 'roll') and v is None:
            continue
        require(type(v) in (int, float) and lo <= v <= hi)
    require(isinstance(data['items'], list) and len(data['items']) <= 500)
    for obj in data['items']:
        require(isinstance(obj, dict) and set(obj)-{'sourceMark'} == {'kind', 'name', 'confidence', 'photo', 'points'})
        kind, pts = obj['kind'], obj['points']
        require(kind in ('control', 'measure', 'ray', 'outline'))
        require(isinstance(obj['name'], str) and 0 < len(obj['name'].strip()) <= 120)
        require(obj['confidence'] in ('Proposed', 'Approximate', 'Verified', 'Rejected'))
        require(coordinate(obj['photo']) if kind == 'control' else obj['photo'] is None)
        require(isinstance(pts, list) and all(coordinate(p, True) for p in pts))
        require(3 <= len(pts) <= 500 if kind == 'outline' else len(pts) == (2 if kind == 'measure' else 1))
        require(kind != 'ray' or c['point'] is not None)
