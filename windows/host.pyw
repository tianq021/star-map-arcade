"""Run the local arcade after Windows sign-in, independently of the browser."""
import logging
from logging.handlers import RotatingFileHandler
import msvcrt
import os
from pathlib import Path
import subprocess
import sys
import threading
import time

ROOT = Path(__file__).resolve().parents[1]
DATA = Path(os.environ["LOCALAPPDATA"]) / "StarMapArcade"
STOP = DATA / "stop.request"


def log_output(stream):
    for line in stream:
        logging.info("%s", line.rstrip())


def supervise(node):
    DATA.mkdir(parents=True, exist_ok=True)
    with (DATA / "host.lock").open("a+b") as lock:
        if lock.tell() == 0:
            lock.write(b"0")
            lock.flush()
        lock.seek(0)
        try:
            msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            return
        logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s", handlers=[
            RotatingFileHandler(DATA / "service.log", maxBytes=512000, backupCount=2, encoding="utf-8")
        ])
        STOP.unlink(missing_ok=True)
        running = DATA / "host.pid"
        running.write_text(str(os.getpid()), encoding="ascii")
        delay = 1
        try:
            while not STOP.exists():
                started = time.monotonic()
                with subprocess.Popen(
                    [node, str(ROOT / "server" / "server.cjs"), "--managed"], cwd=ROOT,
                    env={**os.environ, "ARCADE_PORT": "4173", "ARCADE_DATA_DIR": str(DATA)},
                    stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                    text=True, encoding="utf-8", errors="replace", creationflags=subprocess.CREATE_NO_WINDOW
                ) as child:
                    reader = threading.Thread(target=log_output, args=(child.stdout,), daemon=True)
                    reader.start()
                    while child.poll() is None and not STOP.exists():
                        time.sleep(0.4)
                    if child.poll() is None:
                        child.stdin.close()
                        try:
                            child.wait(timeout=8)
                        except subprocess.TimeoutExpired:
                            child.terminate()
                    child.wait()
                    reader.join(timeout=1)
                    logging.info("Node exited with code %s", child.returncode)
                if time.monotonic() - started > 60:
                    delay = 1
                deadline = time.monotonic() + delay
                while not STOP.exists() and time.monotonic() < deadline:
                    time.sleep(0.4)
                delay = min(60, delay * 2)
        finally:
            running.unlink(missing_ok=True)
            STOP.unlink(missing_ok=True)


if __name__ == "__main__":
    supervise(sys.argv[1])
