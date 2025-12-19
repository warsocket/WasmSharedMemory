#!/usr/bin/env python3
import os
import sys
import http.server

script_dir = os.path.dirname(sys.argv[0])
if script_dir: os.chdir(script_dir)

class CustomHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    # Override the end_headers method to add custom headers
    def end_headers(self):
        # Add security headers
        self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        # Call the base class end_headers method
        super().end_headers()

HandlerClass = CustomHTTPRequestHandler
#HandlerClass = http.server.SimpleHTTPRequestHandler

# Patch in the correct extensions
HandlerClass.extensions_map['.js'] = 'application/javascript'
HandlerClass.extensions_map['.mjs'] = 'application/javascript'
HandlerClass.extensions_map['.png'] = 'image/png'
HandlerClass.extensions_map['.wav'] = 'audio/wav'

# Run the server (like `python -m http.server` does)
http.server.test(HandlerClass, port=8000)