"""Offline local static server, no external dependencies."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import functools,sys
root=Path(__file__).resolve().parent
port=int(sys.argv[1]) if len(sys.argv)>1 else 8080
print(f"Ngọa Long: http://127.0.0.1:{port}/",flush=True)
ThreadingHTTPServer(("127.0.0.1",port),functools.partial(SimpleHTTPRequestHandler,directory=str(root))).serve_forever()
