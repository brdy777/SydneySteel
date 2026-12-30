"""Local-only research viewer. No external connections or writes to the atlas."""
import argparse
import json
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import threading
from urllib.parse import unquote, urlsplit
import webbrowser

from catalog import AREAS, HERE, LOCAL, ROOT, STATES, inventory, original
from ledger import Conflict, Ledger
from properties import OUTPUT


class Handler(BaseHTTPRequestHandler):
    def respond(self, data, mime='application/json', code=200):
        if not isinstance(data, bytes):
            data = json.dumps(data,allow_nan=False).encode()
        self.send_response(code)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Content-Security-Policy',
                         "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Cross-Origin-Resource-Policy','same-origin')
        self.send_header('Cache-Control','private, max-age=300' if mime.startswith('image/') else 'no-store')
        self.end_headers()
        try:
            self.wfile.write(data)
        except (ConnectionResetError,BrokenPipeError,ConnectionAbortedError):
            pass

    def do_GET(self):
        s = self.server
        if self.headers.get('Host') != s.host:
            return self.send_error(403)
        path = unquote(urlsplit(self.path).path)
        prefix,_,key = path[1:].partition('/')
        if path == '/favicon.ico':
            return self.respond(b'',code=204)
        if path == '/api':
            return self.respond(dict(items=s.items,areas=AREAS,states=STATES,
                                     properties=OUTPUT.exists(),**s.ledger.snapshot()))
        if prefix=='history' and key in s.items:
            return self.respond(s.ledger.history(key))
        if prefix=='image' and key in s.items:
            file = original(s.items[key])
        elif path in ('/','/style.css','/viewer.js','/map.js','/geometry.js','/geometry.css'):
            file = HERE / (path[1:] or 'index.html')
        elif path in ('/directory1907.js','/modern.js','/beatonAtlas.js'):
            file = ROOT / 'data' / path[1:]
        elif path=='/comparison' and OUTPUT.exists():
            file = OUTPUT
        else:
            return self.send_error(404)
        mime = 'text/javascript' if file.suffix=='.js' else mimetypes.guess_type(file.name)[0]
        self.respond(file.read_bytes(),mime)

    def do_POST(self):
        s = self.server
        if (self.headers.get('Host') != s.host or self.headers.get('Origin') != 'http://' + s.host
                or self.headers.get('Content-Type') != 'application/json' or self.path!='/save'):
            return self.send_error(403)
        try:
            size = int(self.headers.get('Content-Length','0'))
            if not 0 < size < 1000000:
                raise ValueError('Unexpected size')
            data = json.loads(self.rfile.read(size))
            if 'edits' in data:
                self.respond(dict(revisions=s.ledger.save_many(data['edits'])))
            else:
                rev = s.ledger.save(data['key'],data['rev'],data['row'])
                self.respond(dict(rev=rev))
        except Conflict as err:
            self.respond(dict(error=str(err)),code=409)
        except (ValueError,KeyError,TypeError,IndexError,RecursionError):
            self.respond(dict(error='Check the marks, evidence and references.'),code=400)


def server(folder=LOCAL, port=0):
    folder.mkdir(parents=True, exist_ok=True)
    items = inventory()
    ledger = Ledger(items,folder/'reviews.sqlite')
    app = ThreadingHTTPServer(('127.0.0.1',port),Handler)
    app.host = '127.0.0.1:' + str(app.server_port)
    app.items,app.ledger = items,ledger
    return app


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--no-browser', action='store_true')
    parser.add_argument('--port', type=int, default=0)
    args = parser.parse_args()
    with server(port=args.port) as app:
        url = 'http://' + app.host
        print('Sydney research viewer',url,'\nClose this terminal to stop.',flush=True)
        if not args.no_browser:
            threading.Timer(.4, webbrowser.open, args=[url]).start()
        try:
            app.serve_forever()
        except KeyboardInterrupt:
            pass
