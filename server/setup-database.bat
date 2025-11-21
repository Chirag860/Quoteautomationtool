@echo off
echo ========================================
echo Quote Automation Database Setup
echo ========================================
echo.

REM Set PostgreSQL path (adjust if needed)
set PSQL_PATH="C:\Program Files\PostgreSQL\16\bin\psql.exe"

REM Check if psql exists
if not exist %PSQL_PATH% (
    echo ERROR: PostgreSQL not found at %PSQL_PATH%
    echo Please install PostgreSQL or update the path in this script.
    pause
    exit /b 1
)

echo Step 1: Creating database...
%PSQL_PATH% -U postgres -c "CREATE DATABASE quote_automation;"

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Database might already exist or there was an error.
    echo Continuing with schema setup...
)

echo.
echo Step 2: Running database schema...
%PSQL_PATH% -U postgres -d quote_automation -f "%~dp0src\database\schema.sql"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo SUCCESS! Database setup complete.
    echo ========================================
    echo.
    echo Database: quote_automation
    echo Tables created: 8
    echo.
    echo Next steps:
    echo 1. Copy .env.example to .env
    echo 2. Update database credentials in .env
    echo 3. Run: npm install
    echo 4. Run: npm run dev
    echo.
) else (
    echo.
    echo ========================================
    echo ERROR: Schema setup failed.
    echo ========================================
    echo Please check the error messages above.
    echo.
)

pause
