@echo off
setlocal

set "REPO=E:\code\safety-monitor-install-package"

start "Safety Monitor Dev" cmd /k "cd /d ""%REPO%"" && npm run dev"

timeout /t 8 /nobreak >nul
start "" "http://localhost:5173"

endlocal
