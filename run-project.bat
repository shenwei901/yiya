@echo off

REM Simple wrapper to launch the PowerShell script

REM Change to the script directory
cd /d "%~dp0"

REM Launch the PowerShell script with appropriate execution policy
powershell -NoProfile -ExecutionPolicy Bypass -Command "& '.\launch-project.ps1'"
