"""Run a private IPv4 preview, serving only viewer assets to the local subnet."""
import argparse
import ipaddress
from http.server import ThreadingHTTPServer
from serve import Viewer

class Preview(Viewer):
    def list_directory(self, path):
        self.send_error(404)

class LANServer(ThreadingHTTPServer):
    def verify_request(self, request, client_address):
        return ipaddress.ip_address(client_address[0]) in self.network

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('interface', type=ipaddress.IPv4Interface)
    iface = parser.parse_args().interface
    if not iface.ip.is_private or iface.ip.is_loopback or iface.network.prefixlen < 16:
        parser.error('Specify a private LAN IPv4 address and subnet prefix.')
    with LANServer((str(iface.ip), 8766), Preview) as server:
        server.network = iface.network
        print(f'Phone preview: http://{iface.ip}:8766/  (Ctrl+C to stop)',flush=True)
        server.serve_forever()
