@echo off
cd /d "%~dp0"
set ELECTRON_RUN_AS_NODE=
echo Starting WoollyDesk on your Windows Desktop...
start "" ".\node_modules\electron\dist\electron.exe" .
