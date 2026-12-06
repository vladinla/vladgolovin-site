@echo off
cd /d "%~dp0"
echo Starting Astro local dev server...
npm run dev -- --host 127.0.0.1 --open /
pause
