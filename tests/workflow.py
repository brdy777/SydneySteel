"""Exercise rejection paths on copies, never on the maintained map or handoff."""
from pathlib import Path
import shutil
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import check


class WorkflowTests(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory(prefix="atlas-drift-")
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)
        for name in ["assets/1265.jpg", "data/modern.js", "data/alignment/roads.json",
                     "data/alignment/report.md", "data/alignment/points.csv",
                     "data/alignment/residuals.csv", "data/alignment/map.js"]:
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, path)

    def test_stale_report(self):
        path = self.root / check.ALIGN / "report.md"
        path.write_text(check.read(path).replace("| All |", "| Stale |"), encoding="utf8")
        with self.assertRaisesRegex(SystemExit, "Stale alignment summary"):
            check.check_map(self.root)

    def test_changed_pixel_file(self):
        with (self.root / check.ALIGN / "points.csv").open("a") as f:
            f.write("unexpected row\n")
        with self.assertRaisesRegex(SystemExit, "Stale alignment input points.csv"):
            check.check_map(self.root)

    def test_check_promoted_to_control(self):
        path = self.root / check.ALIGN / "residuals.csv"
        path.write_text(check.read(path).replace(",check,", ",fit,", 1), encoding="utf8")
        with self.assertRaisesRegex(SystemExit, "Junction mismatch"):
            check.check_map(self.root)

    def test_changed_trial_role(self):
        path = self.root / check.ALIGN / "v2" / "observations.csv"
        path.parent.mkdir()
        original = check.read(ROOT / check.ALIGN / "v2" / path.name)
        path.write_text(original.replace(",check,", ",add,", 1), encoding="utf8")
        with self.assertRaisesRegex(SystemExit, "Changed reserved observations"):
            check.check_revision(self.root)

    def test_broken_document_link(self):
        (self.root / "AGENTS.md").write_text("[lost](docs/missing.md)", encoding="utf8")
        with self.assertRaisesRegex(SystemExit, "broken link"):
            check.check_docs(self.root)


if __name__ == "__main__":
    unittest.main(verbosity=2)
