@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Isci Takip sunucusu
where py >nul 2>nul
if errorlevel 1 (python sunucu.py %*) else (py -3 sunucu.py %*)
pause
