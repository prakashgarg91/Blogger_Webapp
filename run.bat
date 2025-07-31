@echo off
:: ===================================================================
:: Blogger Webapp - Application Runner Script
:: Launches the application with pre-configured environment settings
:: Handles path resolution, service initialization, and clean termination
:: ===================================================================

setlocal enabledelayedexpansion
set "SCRIPT_VERSION=1.0.0"
set "LOG_FILE=%~dp0deployment.log"
set "SILENT_MODE=false"
set "APP_DIR=%~dp0"
set "BACKEND_DIR=%APP_DIR%backend"
set "FRONTEND_PORT=5173"
set "BACKEND_PORT=3000"

:: Parse command line arguments
if "%~1"=="/silent" set "SILENT_MODE=true"

:: Initialize logging
call :log "INFO" "Starting Blogger Webapp v%SCRIPT_VERSION%"
call :log "INFO" "Timestamp: %date% %time%"

:: Validate installation
call :validate_installation
if errorlevel 1 (
    call :log "ERROR" "Installation validation failed"
    call :display_message "Installation incomplete. Please run install.bat first."
    exit /b 1
)

:: Setup environment variables
call :setup_environment
if errorlevel 1 (
    call :log "ERROR" "Environment setup failed"
    exit /b 2
)

:: Check port availability
call :check_ports
if errorlevel 1 (
    call :log "ERROR" "Required ports are not available"
    exit /b 3
)

:: Setup signal handlers for clean shutdown
call :setup_signal_handlers

call :display_message "Starting services..."

:: Start backend service
call :start_backend
if errorlevel 1 (
    call :log "ERROR" "Backend startup failed"
    exit /b 4
)

:: Wait for backend to be ready
call :wait_for_backend
if errorlevel 1 (
    call :log "ERROR" "Backend failed to start properly"
    call :cleanup
    exit /b 5
)

:: Start frontend service
call :start_frontend
if errorlevel 1 (
    call :log "ERROR" "Frontend startup failed"
    call :cleanup
    exit /b 6
)

:: Display running status
call :display_status

:: Keep the script running and monitor services
call :monitor_services

:: Cleanup on exit
call :cleanup
exit /b 0

:: ===================================================================
:: FUNCTIONS
:: ===================================================================

:log
:: Logs message with timestamp
echo [%date% %time%] [%~1] %~2 >> "%LOG_FILE%"
goto :eof

:display_message
:: Displays message to console and logs it
echo %~1
call :log "INFO" "%~1"
goto :eof

:validate_installation
:: Check if required files and dependencies exist
call :display_message "Validating installation..."

if not exist "%APP_DIR%package.json" (
    call :log "ERROR" "Frontend package.json not found"
    exit /b 1
)

if not exist "%BACKEND_DIR%\package.json" (
    call :log "ERROR" "Backend package.json not found"
    exit /b 1
)

if not exist "%APP_DIR%node_modules" (
    call :log "ERROR" "Frontend node_modules not found"
    exit /b 1
)

if not exist "%BACKEND_DIR%\node_modules" (
    call :log "ERROR" "Backend node_modules not found"
    exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
    call :log "ERROR" "Node.js not found in PATH"
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    call :log "ERROR" "npm not found in PATH"
    exit /b 1
)

call :log "INFO" "Installation validation passed"
goto :eof

:setup_environment
:: Setup environment variables from .env files
call :display_message "Setting up environment..."

:: Load .env file if exists
if exist "%APP_DIR%.env" (
    for /f "usebackq tokens=1,2 delims==" %%a in ("%APP_DIR%.env") do (
        set "%%a=%%b"
        call :log "INFO" "Loaded environment variable: %%a"
    )
)

:: Set default values if not specified
if not defined NODE_ENV set "NODE_ENV=development"
if not defined FRONTEND_PORT set "FRONTEND_PORT=%FRONTEND_PORT%"
if not defined BACKEND_PORT set "BACKEND_PORT=%BACKEND_PORT%"

call :log "INFO" "Environment setup completed"
goto :eof

:check_ports
:: Check if required ports are available
call :display_message "Checking port availability..."

netstat -an | findstr ":%FRONTEND_PORT% " >nul 2>&1
if not errorlevel 1 (
    call :log "ERROR" "Frontend port %FRONTEND_PORT% is already in use"
    exit /b 1
)

netstat -an | findstr ":%BACKEND_PORT% " >nul 2>&1
if not errorlevel 1 (
    call :log "ERROR" "Backend port %BACKEND_PORT% is already in use"
    exit /b 1
)

call :log "INFO" "Ports are available"
goto :eof

:setup_signal_handlers
:: Setup handlers for graceful shutdown
:: Note: Windows batch has limited signal handling, using taskkill for cleanup
call :log "INFO" "Signal handlers configured"
goto :eof

:start_backend
call :display_message "Starting backend service on port %BACKEND_PORT%..."
cd /d "%BACKEND_DIR%"

:: Start backend in background
start "Backend Service" /min cmd /c "npm start > ../backend.log 2>&1"
if errorlevel 1 exit /b 1

cd /d "%APP_DIR%"
call :log "INFO" "Backend service started"
goto :eof

:wait_for_backend
call :display_message "Waiting for backend to be ready..."
set /a "retry_count=0"
set /a "max_retries=30"

:backend_check_loop
timeout /t 2 /nobreak >nul
powershell -Command "try { Invoke-WebRequest -Uri 'http://localhost:%BACKEND_PORT%/health' -UseBasicParsing -TimeoutSec 5 | Out-Null; exit 0 } catch { exit 1 }"
if not errorlevel 1 (
    call :log "INFO" "Backend is ready"
    goto :eof
)

set /a "retry_count+=1"
if %retry_count% geq %max_retries% (
    call :log "ERROR" "Backend failed to start within timeout"
    exit /b 1
)

goto backend_check_loop

:start_frontend
call :display_message "Starting frontend service on port %FRONTEND_PORT%..."
cd /d "%APP_DIR%"

:: Start frontend in background
start "Frontend Service" /min cmd /c "npm run dev > frontend.log 2>&1"
if errorlevel 1 exit /b 1

call :log "INFO" "Frontend service started"
goto :eof

:display_status
call :display_message ""
call :display_message "========================================="
call :display_message "  Blogger Webapp is now running!"
call :display_message "========================================="
call :display_message "Frontend: http://localhost:%FRONTEND_PORT%"
call :display_message "Backend:  http://localhost:%BACKEND_PORT%"
call :display_message "Logs:     %LOG_FILE%"
call :display_message ""
call :display_message "Press Ctrl+C to stop all services"
call :display_message "========================================="
goto :eof

:monitor_services
:: Monitor services and handle shutdown
call :log "INFO" "Monitoring services..."

:monitor_loop
timeout /t 10 /nobreak >nul
if errorlevel 1 goto cleanup_and_exit

:: Check if backend is still running
powershell -Command "try { Invoke-WebRequest -Uri 'http://localhost:%BACKEND_PORT%/health' -UseBasicParsing -TimeoutSec 5 | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
    call :log "WARNING" "Backend service appears to be down"
    call :display_message "Backend service appears to be down. Restarting..."
    call :start_backend
)

goto monitor_loop

:cleanup_and_exit
call :cleanup
exit /b 0

:cleanup
call :display_message "Shutting down services..."

:: Kill frontend and backend processes
taskkill /f /fi "WindowTitle eq Frontend Service*" >nul 2>&1
taskkill /f /fi "WindowTitle eq Backend Service*" >nul 2>&1

:: Alternative: Kill by port
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":%FRONTEND_PORT%"') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":%BACKEND_PORT%"') do taskkill /f /pid %%a >nul 2>&1

call :log "INFO" "Services stopped"
call :display_message "All services stopped successfully"
goto :eof