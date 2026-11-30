import argparse
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

import build_api


class SPAHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(build_api.ROOT), **kwargs)

    def log_message(self, format, *args):
        if build_api.API_ONLY:
            super().log_message(format, *args)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path.startswith("/api/"):
            build_api.serve_api(self, catalog)
        elif build_api.API_ONLY:
            self.send_error(404)
        elif path.startswith("/characters/"):
            self.path = "/index.html"
            super().do_GET()
        else:
            super().do_GET()

    def do_HEAD(self):
        if build_api.API_ONLY or urlsplit(self.path).path.startswith("/api/"):
            self.send_error(404)
        else:
            super().do_HEAD()

    def do_POST(self):
        build_api.serve_api(self, catalog)

    def translate_path(self, path):
        resolved = Path(super().translate_path(path))
        if resolved.relative_to(build_api.ROOT).parts[:1] not in (
            (), ("assets",), ("css",), ("js",), ("guides",),
            ("index.html",), ("404.html",), ("ads.txt",),
            ("about.html",), ("privacy.html",),
            ("robots.txt",), ("sitemap.xml",),
        ):
            return str(build_api.ROOT / "404.html" / "missing")
        return str(resolved)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--delete-build", type=int, metavar="ID")
    args = parser.parse_args()
    build_api.initialize()
    if args.delete_build is not None:
        if not build_api.remove_build(args.delete_build):
            raise SystemExit("Build not found")
        print("Deleted build", args.delete_build)
    else:
        catalog = build_api.load_catalog()
        port = int(os.environ.get("RAVENSWATCHER_PORT", "8000"))
        with ThreadingHTTPServer(("127.0.0.1", port), SPAHandler) as server:
            print(f"Serving at http://127.0.0.1:{port}")
            server.serve_forever()
