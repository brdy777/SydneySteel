"""Explicitly synchronize a clean, reviewed Sydney Atlas branch with GitHub."""
import os
import subprocess
import sys
from pathlib import Path

URL = "https://github.com/brdy777/SydneySteel.git"
BASE = "atlas/integration"


def git(*args, **kwargs):
    return subprocess.check_output(["git", *args], text=True, **kwargs).strip()


def require(ok, why):
    if not ok:
        raise SystemExit(why)


def sync():
    branch = git("branch", "--show-current")
    require(branch and branch not in ("gh-pages", "master", "3d-steelplant"),
            "Switch to a development branch first.")
    for flags in [[], ["--push"]]:
        require(git("remote", "get-url", *flags, "--all", "origin") == URL,
                "Check origin. Expected the SydneySteel GitHub HTTPS URL.")
    require(not git("status", "--porcelain"), "Review and commit pending changes before syncing.")
    require(not any(Path(git("rev-parse", "--git-path", f)).exists() for f in
                    ("MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply")),
            "Finish the Git operation first.")
    ref = "refs/heads/" + branch
    tracking = "refs/remotes/origin/" + branch
    upstream = git("for-each-ref", "--format=%(upstream)", ref)
    require(upstream in ("", tracking), "Unexpected upstream. Check git branch -vv.")
    git("fetch", "--prune", "origin")
    existing = bool(git("for-each-ref", "--format=%(objectname)", tracking))
    require(existing or not upstream, "Upstream disappeared. Check GitHub before recreating it.")
    base = tracking if existing else "refs/remotes/origin/" + BASE
    head = git("rev-parse", "HEAD")
    ahead, behind = map(int, git("rev-list", "--left-right", "--count", head + "..." + base).split())
    require(not (ahead and behind), "Histories diverged. Preserve both and review the difference.")
    if behind:
        require(existing, "Start new work from the current integration branch.")
        git("merge", "--ff-only", tracking)
    elif ahead or not existing:
        changes = git("log", "-m", "--format=", "--name-only", "--no-renames", "-z",
                      base + ".." + head).split("\0")
        for path in changes:
            name = path.strip().lower()
            require(not (name.startswith(("runtime/", "assets/", ".github/workflows/", "node_modules/"))
                         or name.split("/")[-1].startswith(".env")
                         or name.endswith((".sqlite", ".sqlite3", ".db", ".pem", ".key", ".bundle"))),
                    "Separate review required for " + path)
        # Permit only the reviewed commit and its same-name destination through the guard.
        git("push", "--no-follow-tags", "origin", head + ":" + ref,
            env=dict(os.environ, ATLAS_REVIEWED_PUSH=ref + "@" + head))
    require(git("branch", "--show-current") == branch, "Branch changed during sync.")
    if not upstream:
        git("branch", "--set-upstream-to=origin/" + branch, branch)
    remote = git("ls-remote", "--exit-code", "origin", ref).split()[0]
    require(git("rev-parse", "HEAD") == remote == git("rev-parse", "@{upstream}"),
            "The branch changed during sync. Inspect both tips.")
    require(not git("status", "--porcelain"), "New edits remain on this PC.")
    print(f"Verified {branch} on GitHub at {remote}")


if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parents[1])
    require(len(sys.argv) == 1, "Use git sync with no arguments.")
    try:
        sync()
    except subprocess.CalledProcessError as error:
        sys.exit(error.returncode)
