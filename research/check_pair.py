"""Run from the repo root with a disposable Git clone, profile and review database."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import threading
from serve import server

root = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as folder, server(Path(folder)) as app:
    threading.Thread(target=app.serve_forever, daemon=True).start()
    try:
        repo = Path(folder) / 'test'
        subprocess.run(['git', 'clone', '-q', '--no-hardlinks', root, repo], check=True)
        for name in ['live-app/pair.js', 'research/windows.cjs', 'research/preload.cjs', 'live-app/main.cjs']:
            shutil.copyfile(root / name, repo / name)
        env = dict(os.environ, SYDNEY_DESK_PORT=str(app.server_port), SYDNEY_TEST_COPY=str(repo))
        env.pop('ELECTRON_RUN_AS_NODE', None)
        subprocess.run(['node', root / 'research/check_pair.cjs', repo], env=env, check=True)
    finally:
        app.shutdown()
