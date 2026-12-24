@echo off
chcp 65001 >nul
title Сборка установщика Волна для Windows
echo.
echo ==================================================
echo   Волна — сборка установщика Windows (.exe)
echo ==================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [Ошибка] Node.js не найден. Установите Node.js 20+ LTS с https://nodejs.org
  pause
  exit /b 1
)

echo [1/3] Установка зависимостей...
call npm install
if %errorlevel% neq 0 (
  echo [Ошибка] Не удалось установить зависимости.
  pause
  exit /b %errorlevel%
)

echo [2/3] Установка Electron и electron-builder...
call npm install -D electron electron-builder
if %errorlevel% neq 0 (
  echo [Ошибка] Не удалось установить Electron.
  pause
  exit /b %errorlevel%
)

echo [3/3] Сборка интерфейса и установщика NSIS (.exe)...
call npm run electron:build
if %errorlevel% neq 0 (
  echo [Ошибка] Сборка завершилась с ошибкой.
  pause
  exit /b %errorlevel%
)

echo.
echo Готово! Установщик сохранён в папке "release".
if exist release explorer release
pause
