"""Run the atlas and the local archive desk together, with an isolated desktop profile."""
import os
from pathlib import Path
import subprocess
import sys
import threading

from catalog import ROOT, LOCAL
from serve import server


def run():
    dist = ROOT/'node_modules'/'electron'/'dist'
    exe = dist / ('electron.exe' if os.name=='nt' else
                  'Electron.app/Contents/MacOS/Electron' if sys.platform=='darwin' else 'electron')
    if not exe.is_file():
        raise SystemExit('Missing desktop dependencies. Install with npm ci in the research checkout.')
    with server() as desk:
        threading.Thread(target=desk.serve_forever,daemon=True).start()
        env = os.environ.copy()
        env.pop('ELECTRON_RUN_AS_NODE',None)
        env['SYDNEY_DESK_PORT'] = str(desk.server_port)
        print('Running the local Atlas and Archive desk. Close the Atlas to end this session.',flush=True)
        try:
            return subprocess.call([str(exe),str(ROOT),'--user-data-dir='+str(LOCAL/'profile')],
                                   cwd=ROOT,env=env)
        finally:
            desk.shutdown()


if __name__=='__main__':
    sys.exit(run())
