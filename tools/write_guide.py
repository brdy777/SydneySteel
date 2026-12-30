"""Generate the public launch and handoff guide."""
from pathlib import Path
import sys

guide = """# Sydney Atlas

Explore Sydney, Cape Breton from 1900 to 2026, then compare a dated photograph with the map. The desktop map works offline after setup.

**Returning to the project?** [Resume the joint 1942 Victoria Park review](docs/NEXT.md). The [Archive Desk manual](research/README.md) covers photo marks, camera sketches and applying observations.

## Open the project

| Windows launcher | Use it for |
| --- | --- |
| **Start Atlas with Research.cmd** | Work with the Atlas and Archive Desk together. Keep the console open. Close the Atlas to end the session. |
| **Start Sydney Atlas.cmd** | Explore the map on its own. It remembers the view and refreshes on saved map changes. |
| **Start Sydney Research.cmd** | Review photographs in a browser without the Atlas editing bridge. |

For a new workspace, install Git, Node.js with npm and Python 3.10 or newer. Use a full clone so that archive files, the Git branch and the editor checks are available. From a terminal in a new parent folder run

~~~sh
git clone --branch research/atlas-preview https://github.com/brdy777/SydneySteel.git
cd SydneySteel
npm ci
python research/catalog.py
~~~

Use `python3` where needed. On a graphical Linux or macOS desktop run `python3 research/paired.py`. For an existing checkout, [check the branch and sync first](docs/WORKFLOW.md). In a headless workspace start with the evidence and automated tests. A graphical session is needed for joint visual review.

The optional **Load Sydney Property Data.cmd** downloads public records. Saved reviews, geometry sketches and the desktop profile stay private to each workspace. See [how to carry work between machines](research/CONTINUE.md) before retiring a checkout.

## Explore the Atlas

- Drag to move, scroll to zoom and click a place for details. Press **/** to search. The compass beside Sydney Atlas returns to downtown.
- Drag the year slider or use the arrows for one year at a time. The buttons below jump to reference dates. Look below them for the map source and available photographs.
- Choose **Dark**, **Paper** or **Coast**. Select **3D** to tilt the same map. Building heights are illustrative. Points mark locations without a known outline.

## A short tour

Find **Victoria Park** in 1900, then move to 1942 and open the aerial photograph. Try **Coke ovens** in 1952 for a dated account of Battery No. 5. Choose **1988–96** and search for **Charlotte St** to see how a street name was inferred.

## Reading a year

The date is a way to explore the evidence. Some years reuse an earlier map, and some photographs have approximate dates. Gaps do not establish that a building disappeared. The shoreline and brooks use one provisional 1988–96 reference across dates. Search for **Prince Street** or **Prince St**. Select Prince or Grand Lake in 1933 and 1934 to see the unresolved fork. Select a street segment to read its own source when dates vary along the route.

The 1988–96 survey includes vegetation, wetlands and sports grounds. Its start year does not date their appearance. From 1997 through 2025 the map retains older roads where later records leave gaps. The [street comparison](data/roadReview.csv) lists possible matches for review. The 2006 study overlay is excluded. The 2026 map combines provincial records from different years.

## Project guides

- [Next session](docs/NEXT.md) · [Long-term plan](docs/PLAN.md) · [Decisions](docs/DECISIONS.md)
- [Research method](docs/RESEARCH.md) · [Archive Desk controls](research/README.md)
- [Architecture and data storage](docs/ARCHITECTURE.md) · [Git and testing](docs/WORKFLOW.md) · [Contributor instructions](AGENTS.md)
"""
target = Path(__file__).resolve().parents[1] / "README.md"
if "--check" in sys.argv:
    if target.read_text(encoding="utf8") != guide:
        sys.exit("Regenerate README with python tools/write_guide.py")
else:
    target.write_text(guide, encoding="utf8")
