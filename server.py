import http.server
from functools import partial
import s7t1

# class Handler(http.SimpleHTTPRequestHandler):
#     def do_POST(self):

# handler = partial(
#     http.server.SimpleHTTPRequestHandler, directory="outputs/codearena-frontend"
# )

# server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
# server.serve_forever()
# print(f"Открой http://127.0.0.1:{server.server_port}/")

print(s7t1._shorten(6, 36))
print("Привет")
