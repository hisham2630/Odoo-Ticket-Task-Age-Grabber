@echo off
REM Odoo Ticket Task Age Grabber - Batch Runner
REM This script runs the Excel processing and keeps the window open

echo ========================================
echo Odoo Ticket Task Age Grabber
echo ========================================
echo.
echo Starting Excel processing...
echo.

REM Run the Node.js script
node index.js

echo.
echo ========================================
echo Processing Complete!
echo ========================================
echo.
echo Press any key to close this window...
pause > nul
