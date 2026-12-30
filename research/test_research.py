import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from ledger import Conflict, Ledger

from catalog import inventory
from properties import compare


class Sources(unittest.TestCase):
    def test_periods(self):
        rows = inventory(True)
        self.assertEqual(rows['rcaf']['period'], 'Within')
        self.assertEqual(rows['museum-3']['period'], 'Undated')
        self.assertEqual(rows['museum-visit-01']['period'], 'Overlap')
        self.assertEqual(rows['ns-5093-1']['period'], 'Outside')
        self.assertNotIn('Victoria Park', rows['wm-protector']['areas'])

    def test_overlaps(self):
        def square(a,b):
            return [[a,a],[a,b],[b,b],[b,a],[a,a]]
        def home(x):
            return dict(aan='012', x_coord=str(x), y_coord=str(x))
        feature = dict(geometry=dict(type='MultiPolygon', coordinates=[
            [square(.001,.01),square(.003,.005)], [square(.012,.013)]]),
            properties=dict(gen_class='Residential'))
        rows = compare([home(.002),home(.004),home(.006),home(.0125),dict(aan='0')], [feature])
        self.assertEqual([r['match'] for r in rows], ['Shared outline','No overlap',
                         'Shared outline','Residential overlap','No coordinates'])
        self.assertIsNone(rows[0]['year'])
        self.assertEqual(rows[0]['account'], '012')


class Decisions(unittest.TestCase):
    def test_shared_objects(self):
        with TemporaryDirectory() as folder:
            db = Ledger(inventory(),Path(folder)/'test.sqlite')
            r = db.snapshot()['rows']['rcaf']
            sky = r['objects'][-1]
            for bad in ([dict(sky,mark='missing')],[sky,sky],[dict(sky,name='Different')],
                        [dict(sky,confidence='Certain')],[dict(sky,note='')]):
                with self.assertRaises(ValueError):
                    db.save('rcaf',0,dict(r,objects=bad))
            old = dict(r)
            del old['objects']
            rev = db.save('rcaf',0,old)
            self.assertEqual(db.snapshot()['rows']['rcaf'],old)
            db.save('rcaf',rev,r)
            self.assertEqual(db.snapshot()['rows']['rcaf'],r)

    def test_restore_and_reject_stale_or_dangling_edits(self):
        with TemporaryDirectory() as folder:
            path = Path(folder) / 'test.sqlite'
            db = Ledger(inventory(),path)
            links = db.snapshot()['rows']['museum-3']['links']
            self.assertIn('Prince and Princess', inventory()[links[-1][1]]['title'])
            k = 'museum-9'
            base = db.snapshot()['rows'][k]
            edit = dict(base, status='Unusable')
            rev = db.save(k,0,edit)
            self.assertEqual(Ledger(inventory(),path).snapshot()['rows'][k],edit)
            with self.assertRaises(Conflict):
                db.save(k,0,base)
            with self.assertRaises(Conflict):
                db.save(k,rev,dict(edit,marks=[]))
            with self.assertRaises(ValueError):
                db.save(k,rev,dict(edit,subject=[900,500]))
            db.save(k,rev,db.history(k)[-1]['row'])
            self.assertEqual(db.snapshot()['rows'][k],base)
            self.assertEqual(len(db.history(k)),3)


if __name__ == '__main__':
    unittest.main()
