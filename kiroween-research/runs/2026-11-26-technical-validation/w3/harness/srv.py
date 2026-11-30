# W3 harness server (own code): static files + POST /result/<name> -> results/<name>.json
import http.server, sys, os, json
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.wasm':'application/wasm','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.whl':'application/zip','.zip':'application/zip'}
    def do_POST(self):
        n = self.path.rsplit('/',1)[-1].replace('..','')
        body = self.rfile.read(int(self.headers.get('Content-Length',0)))
        os.makedirs('results', exist_ok=True)
        with open(f'results/{n}.json','ab') as f: f.write(body+b'\n')
        self.send_response(204); self.end_headers()
    def end_headers(self):
        self.send_header('Cache-Control','no-store'); super().end_headers()
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), H).serve_forever()
