@echo off
setlocal
cd /d "%~dp0"
echo Malta Highway - Integrated preview 2026.12.15-r1
echo Keep this window open while playing. Close it to stop the server.
where py >nul 2>nul
if not errorlevel 1 (
  py -3 -c "import sys" >nul 2>nul
  if not errorlevel 1 (
    start "" "http://localhost:8000/malta-highway/"
    py -3 -m http.server 8000 --bind 127.0.0.1
    goto end
  )
)
if exist "%LOCALAPPDATA%\Programs\Python\Python313\python.exe" (
  start "" "http://localhost:8000/malta-highway/"
  "%LOCALAPPDATA%\Programs\Python\Python313\python.exe" -m http.server 8000 --bind 127.0.0.1
  goto end
)
python -c "import sys" >nul 2>nul
if errorlevel 1 (
  echo Python 3 is required. Install it from python.org and try again.
  pause
  exit /b 1
)
start "" "http://localhost:8000/malta-highway/"
python -m http.server 8000 --bind 127.0.0.1
:end
pause
