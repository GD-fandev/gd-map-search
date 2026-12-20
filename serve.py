from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import re
from urllib.parse import urlsplit

class Viewer(SimpleHTTPRequestHandler):
    def __init__(self,*args):
        super().__init__(*args,directory=str(Path(__file__).parent/"public"))

    def send_head(self):
        if re.fullmatch(r"/(?:embed(?:/[\w-]+)?|map/[\w-]+)?/?",urlsplit(self.path).path):
            self.path="/index.html"
        return super().send_head()

if __name__=="__main__":
    print("http://127.0.0.1:8765/")
    ThreadingHTTPServer(("127.0.0.1",8765),Viewer).serve_forever()
