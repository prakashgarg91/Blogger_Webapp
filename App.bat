@echo off

REM Check if node_modules exists
IF NOT EXIST node_modules (
    echo node_modules not found. Installing dependencies...
    call npm install
    IF %ERRORLEVEL% NEQ 0 (
        echo npm install failed. Please check the error messages above.
        pause
        exit /b %ERRORLEVEL%
    )
)

echo Starting the development server...
call npm run dev

REM Keep the window open after the server starts (optional, depends on npm run dev behavior)
REM If npm run dev keeps the window open, this line might not be reached until server stops.
pause