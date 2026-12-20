"""Serve just the static site under a Pages-like project prefix."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


class Site(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        path = urlsplit(path).path
        if path.startswith("/RecallOS/"):
            relative = path[len("/RecallOS/"):] or "index.html"
            target = (ROOT / relative).resolve()
            if (target.is_relative_to(ROOT) and target.is_file() and
                    target.relative_to(ROOT).parts[0] in {
                        "index.html", "sw.js", "style.css", "js", "vendor",
                        "manifest.webmanifest", "icon.svg"}):
                return str(target)
        return str(ROOT / "missing-page")


ThreadingHTTPServer(("127.0.0.1", 8080), Site).serve_forever()
