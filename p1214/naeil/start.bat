@echo off
rem ============================================================
rem  Naeil House - start.bat  (double-click to run the site)
rem   1) find Python  2) make .venv  3) install packages
rem   4) migrate DB + load data (first run only)   5) open browser and run server
rem  Stop the server: Ctrl + C   /   Change port: PORT below
rem ============================================================
setlocal
cd /d "%~dp0"
set "PORT=8000"
set "PY="

if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" -c "import sys" >nul 2>&1
  if errorlevel 1 (
    echo [INFO] .venv was made on another PC. Making it again...
    rmdir /s /q ".venv"
  )
)
if exist ".venv\Scripts\python.exe" goto install

py -3 -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if not errorlevel 1 set "PY=py -3"
if defined PY goto makevenv
python -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if not errorlevel 1 set "PY=python"
if defined PY goto makevenv
if exist "C:\python313\python.exe" set "PY=C:\python313\python.exe"
if defined PY goto makevenv
echo [ERROR] Python 3.10 or newer was not found.
echo         Install it from https://www.python.org/downloads/ and check "Add python.exe to PATH".
goto fail

:makevenv
echo [1/4] Making virtual environment (.venv) ...
%PY% -m venv .venv
if errorlevel 1 goto fail

:install
echo [2/4] Checking packages ...
".venv\Scripts\python.exe" -c "import django, dotenv" >nul 2>&1
if not errorlevel 1 goto migrate
".venv\Scripts\python.exe" -m pip install --disable-pip-version-check -r requirements.txt
if errorlevel 1 goto fail

:migrate
echo [3/4] Preparing database ...
".venv\Scripts\python.exe" manage.py migrate --verbosity 0
if errorlevel 1 goto fail
".venv\Scripts\python.exe" manage.py load_data --if-empty
if errorlevel 1 goto fail

echo [4/4] http://127.0.0.1:%PORT%/   (stop: Ctrl + C)
start "" /min cmd /c "ping -n 4 127.0.0.1 >nul & start http://127.0.0.1:%PORT%/"
".venv\Scripts\python.exe" manage.py runserver 127.0.0.1:%PORT%
if errorlevel 1 goto fail
goto end

:fail
echo.
echo [STOPPED] Please check the message above.
pause

:end
endlocal
