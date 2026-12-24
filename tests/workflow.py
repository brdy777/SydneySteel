"""Exercise rejection paths on copies, never on the maintained map or handoff."""
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "tools"))
import check


class WorkflowTests(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory(prefix="atlas-drift-")
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)

    def test_broken_document_link(self):
        (self.root / "AGENTS.md").write_text("[lost](docs/missing.md)", encoding="utf8")
        with self.assertRaisesRegex(SystemExit, "broken link"):
            check.check_docs(self.root)


if __name__ == "__main__":
    unittest.main(verbosity=2)
