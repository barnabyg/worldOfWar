@echo off
setlocal
title World of War
pushd "%~dp0" || exit /b 1

where node.exe >nul 2>&1 || goto missing
where npm.cmd >nul 2>&1 || goto missing
if not exist "node_modules\.bin\vite.cmd" goto install
if exist "node_modules\papaparse\package.json" goto launch

:install
echo Installing World of War dependencies...
call npm.cmd ci --include=dev
if errorlevel 1 goto failed

:launch
echo Keep this window open while using World of War.
call npm.cmd run dev -- --open
if errorlevel 1 goto failed
popd
exit /b 0

:missing
echo Install Node.js 24 with npm from https://nodejs.org/ and try again.
goto stop

:failed
echo World of War could not start. Check the messages above.

:stop
popd
pause
exit /b 1
