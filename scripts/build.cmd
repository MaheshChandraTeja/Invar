@echo off
REM Invar — Windows build (CMD wrapper)
powershell -ExecutionPolicy Bypass -File "%~dp0build.ps1" %*
