@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 -c "import sys; assert sys.version_info >= (3,9)" >nul 2>nul
  if not errorlevel 1 (
    py -3 "%~dp0malta-highway\tools\launcher.py" %*
    goto done
  )
)
where python >nul 2>nul
if not errorlevel 1 (
  python -c "import sys; assert sys.version_info >= (3,9)" >nul 2>nul
  if not errorlevel 1 (
    python "%~dp0malta-highway\tools\launcher.py" %*
    goto done
  )
)
for /d %%P in ("%LOCALAPPDATA%\Programs\Python\Python3*") do (
  if exist "%%~fP\python.exe" (
    "%%~fP\python.exe" -c "import sys; assert sys.version_info >= (3,9)" >nul 2>nul
    if not errorlevel 1 (
      "%%~fP\python.exe" "%~dp0malta-highway\tools\launcher.py" %*
      goto done
    )
  )
)
echo Python 3.9 or later not found. Install from python.org.
pause
exit /b 1
:done
set "RESULT=%errorlevel%"
if not "%RESULT%"=="0" pause
exit /b %RESULT%
