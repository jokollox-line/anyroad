"""Safe Windows-friendly local launcher and fast-forward updater."""
import argparse
import functools
import http.server
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser

ROOT = Path(__file__).resolve().parents[2]
HOST, PORT = "127.0.0.1", 8000
URL = "http://localhost:8000/malta-highway/"
REMOTE = {"https://github.com/jokollox-line/anyroad.git", "https://github.com/jokollox-line/anyroad", "git@github.com:jokollox-line/anyroad.git", "ssh://git@github.com/jokollox-line/anyroad.git"}

def find_git():
    candidates = [shutil.which("git")]
    for env in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"):
        base = os.environ.get(env)
        if base:
            candidates.extend(str(Path(base) / p) for p in ("Git/cmd/git.exe", "Programs/Git/cmd/git.exe"))
    return next((p for p in candidates if p and Path(p).is_file()), None)

def git(*args):
    exe = find_git()
    if not exe:
        raise RuntimeError("Git not found. Install Git for Windows and reopen this launcher.")
    result = subprocess.run([exe, "-C", str(ROOT), *args], text=True, capture_output=True, timeout=180)
    if result.returncode:
        raise RuntimeError("Git " + args[0] + " failed: " + (result.stderr.strip() or result.stdout.strip()))
    return result.stdout.strip()

def check_update():
    if not (ROOT / ".git").exists():
        raise RuntimeError("This is not a Git clone. Clone the repository once; ZIP downloads cannot be updated in place.")
    if Path(git("rev-parse", "--show-toplevel")).resolve() != ROOT.resolve():
        raise RuntimeError("Launcher must be inside the root of the Malta Highway clone.")
    if git("remote", "get-url", "origin").rstrip("/") not in REMOTE:
        raise RuntimeError("Unexpected origin remote; refusing to update.")
    branch = git("branch", "--show-current")
    if branch not in ("main", "carlos-development"):
        raise RuntimeError("Choose main or carlos-development before updating. Your current branch was not changed.")
    if git("status", "--porcelain", "--untracked-files=normal"):
        raise RuntimeError("Local changes or untracked files found. Commit or move them yourself before updating.")
    git("fetch", "--no-tags", "origin", f"refs/heads/{branch}:refs/remotes/origin/{branch}")
    local, remote = git("rev-parse", "HEAD"), git("rev-parse", f"origin/{branch}")
    if local == remote:
        return local
    base = git("merge-base", "HEAD", f"origin/{branch}")
    if base != local:
        raise RuntimeError("Local branch is ahead or diverged. No merge or reset was attempted.")
    if git("status", "--porcelain", "--untracked-files=normal") or git("rev-parse", "HEAD") != local or git("branch", "--show-current") != branch:
        raise RuntimeError("Local state changed during fetch. Retry after inspecting Git status.")
    git("merge", "--ff-only", remote)
    if git("rev-parse", "HEAD") != remote:
        raise RuntimeError("Updated revision did not match fetched revision.")
    return remote

def version():
    try:
        return git("rev-parse", "--short=12", "HEAD")
    except (RuntimeError, subprocess.SubprocessError):
        return "ZIP / unknown commit"

def occupied():
    with socket.socket() as sock:
        sock.settimeout(.3)
        return sock.connect_ex((HOST, PORT)) == 0

def play():
    if not (ROOT / "malta-highway/index.html").is_file():
        raise RuntimeError("Game files are missing.")
    if occupied():
        raise RuntimeError("Port 8000 is already in use. Close the previous game server window (Ctrl+C), then retry. No processes were stopped.")
    commit = version()
    class Handler(http.server.SimpleHTTPRequestHandler):
        def do_GET(self):
            if self.path == "/__malta_launcher_ready__":
                b = json.dumps({"game":"malta-highway","commit":commit}).encode()
                self.send_response(200)
                self.send_header("Content-Type","application/json")
                self.send_header("Cache-Control","no-store")
                self.send_header("Content-Length",str(len(b)))
                self.end_headers()
                self.wfile.write(b)
            else:
                super().do_GET()
        def end_headers(self):
            self.send_header("Cache-Control", "no-cache")
            super().end_headers()
    handler = functools.partial(Handler, directory=str(ROOT))
    # Binding itself is the definitive port ownership check.
    with http.server.ThreadingHTTPServer((HOST, PORT), handler) as server:
        server.daemon_threads = True
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            for _ in range(30):
                try:
                    with urllib.request.urlopen(f"http://{HOST}:{PORT}/__malta_launcher_ready__", timeout=.5) as response:
                        if json.load(response) == {"game":"malta-highway","commit":commit}:
                            break
                except (OSError, ValueError):
                    time.sleep(.1)
            else:
                raise RuntimeError("Game server did not become ready.")
            print("FinishLine Simulator 2027 | commit",commit,flush=True)
            print("Open",URL,"| Ctrl+C to stop",flush=True)
            webbrowser.open(URL)
            while thread.is_alive():
                thread.join(.5)
        finally:
            server.shutdown()
            thread.join(2)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["play", "update", "update-play"])
    mode = parser.parse_args().mode
    try:
        if mode in ("update", "update-play"):
            if occupied():
                raise RuntimeError("Close the old game server before updating.")
            print("Current commit:",version(),flush=True)
            print("Verified revision:",check_update(),flush=True)
            if mode == "update-play":
                # Reload the newly updated launcher, not the old in-memory code.
                return subprocess.call([sys.executable, str(Path(__file__).resolve()), "play"])
        else:
            play()
        return 0
    except KeyboardInterrupt:
        return 0
    except (RuntimeError, OSError, subprocess.SubprocessError) as exc:
        print("FinishLine Simulator 2027:",exc,file=sys.stderr)
        return 1

if __name__ == "__main__":
    sys.exit(main())
