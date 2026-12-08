@echo off
setlocal
cd /d "%~dp0"

where python >nul 2>&1
if errorlevel 1 (
    echo Python is required to start the game. Install Python and try again.
    pause
    exit /b 1
)

echo Starting Football Journey...
echo Keep this window open while playing. Close it to stop the server.
echo.
python -c "import http.server, threading, webbrowser; server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), http.server.SimpleHTTPRequestHandler); url = 'http://127.0.0.1:' + str(server.server_port) + '/index.html'; print('Game: ' + url, flush=True); threading.Timer(0.5, lambda: webbrowser.open(url)).start(); server.serve_forever()"
if errorlevel 1 pause
