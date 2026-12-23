# Runs the app on this computer: python3 serve.py
# Then open http://localhost:8123
# It tells the browser not to keep old copies, so a refresh shows new changes.
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


os.chdir(os.path.dirname(os.path.abspath(__file__)))
print('Open http://localhost:8123')
ThreadingHTTPServer(('127.0.0.1', 8123), NoCacheHandler).serve_forever()
