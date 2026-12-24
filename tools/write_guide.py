"""Keep the desktop guide independent of research utilities."""
from pathlib import Path
import sys

guide = """# Sydney Atlas

**Double-click Start Sydney Atlas.cmd** to explore Sydney, Cape Breton, from 1900 to 2026. The map works offline. Leave the window open while the app is being updated. It refreshes when changes are saved and remembers your view.

- Drag to move, scroll to zoom and click a place for details. Press **/** to search. The compass beside Sydney Atlas returns to downtown.
- Drag the year slider or use the arrows for one year at a time. The buttons below jump to reference dates. Look below them for the map source and available photographs.
- Choose **Dark**, **Paper** or **Coast**. Select **3D** to tilt the same map. Building heights are illustrative. Points mark locations without a known outline.

## A short tour

Find **Victoria Park** in 1900, then move to 1942 and open the aerial photograph. Try **Coke ovens** in 1952 for a dated account of Battery No. 5. Choose **1988–96** and search for **Charlotte St** to see how a street name was inferred.

## Reading a year

The date is a way to explore the evidence. Some years reuse an earlier map, and some photographs have approximate dates. Gaps do not establish that a building disappeared. The shoreline and brooks use one provisional 1988–96 reference across dates. Recent streets have partial coverage, and the 2026 map combines records from different years.
"""
target = Path(__file__).resolve().parents[1] / "README.md"
if "--check" in sys.argv:
    if target.read_text(encoding="utf8") != guide:
        sys.exit("Regenerate README with python tools/write_guide.py")
else:
    target.write_text(guide, encoding="utf8")
