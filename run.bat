@echo off
setlocal
title Jacob Anime - Development

where node.exe >nul 2>nul
if errorlevel 1 (
    echo Node.js belum ditemukan. Install Node.js 22.12 atau lebih baru terlebih dahulu.
    pause
    exit /b 1
)

node "%~dp0scripts\run-dev.mjs" %*
if errorlevel 1 (
    echo.
    echo Website belum dapat dijalankan. Periksa pesan di atas.
    pause
    exit /b 1
)
exit /b 0
