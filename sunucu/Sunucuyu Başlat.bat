@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Isci Takip sunucusu
where py >nul 2>nul && (py -3 sunucu.py %*) || (python sunucu.py %*)
pause
