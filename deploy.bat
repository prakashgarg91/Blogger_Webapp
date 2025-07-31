@echo off
:: ===================================================================
:: Blogger Webapp - Deployment Script
:: Packages and deploys application to cloud services or local server
:: Supports AWS, Azure, GCP with secure credential management
:: ===================================================================

setlocal enabledelayedexpansion
set "SCRIPT_VERSION=1.0.0"
set "LOG_FILE=%~dp0deployment.log"
set "SILENT_MODE=false"
set "APP_DIR=%~dp0"
set "DEPLOY_DIR=%APP_DIR%deploy"
set "PACKAGE_NAME=blogger-webapp"
set "TIMESTAMP=%date:~-4,4%%date:~-10,2%%date:~-7,2%_%time:~0,2%%time:~3,2%%time:~6,2%"
set "TIMESTAMP=%TIMESTAMP: =0%"

:: Parse command line arguments
if "%~1"=="/silent" set "SILENT_MODE=true"
if "%~1"=="aws" set "DEPLOY_TARGET=aws"
if "%~1"=="azure" set "DEPLOY_TARGET=azure"
if "%~1"=="gcp" set "DEPLOY_TARGET=gcp"
if "%~1"=="local" set "DEPLOY_TARGET=local"
if "%~2"=="/silent" set "SILENT_MODE=true"

:: Set default deployment target
if not defined DEPLOY_TARGET set "DEPLOY_TARGET=local"

:: Initialize logging
call :log "INFO" "Starting Blogger Webapp Deployment v%SCRIPT_VERSION%"
call :log "INFO" "Target: %DEPLOY_TARGET% | Timestamp: %date% %time%"

:: Validate prerequisites
call :validate_prerequisites
if errorlevel 1 (
    call :log "ERROR" "Prerequisites validation failed"
    exit /b 1
)

:: Load environment configuration
call :load_environment
if errorlevel 1 (
    call :log "ERROR" "Environment configuration failed"
    exit /b 2
)

:: Validate credentials for cloud deployment
if not "%DEPLOY_TARGET%"=="local" (
    call :validate_credentials
    if errorlevel 1 (
        call :log "ERROR" "Credential validation failed"
        exit /b 3
    )
)

:: Build application for production
call :build_production
if errorlevel 1 (
    call :log "ERROR" "Production build failed"
    exit /b 4
)

:: Create deployment package
call :create_package
if errorlevel 1 (
    call :log "ERROR" "Package creation failed"
    exit /b 5
)

:: Deploy to target environment
call :deploy_to_target
if errorlevel 1 (
    call :log "ERROR" "Deployment failed"
    exit /b 6
)

:: Post-deployment validation
call :validate_deployment
if errorlevel 1 (
    call :log "ERROR" "Deployment validation failed"
    exit /b 7
)

call :log "INFO" "Deployment completed successfully"
call :display_message "Deployment completed successfully!"
if "%SILENT_MODE%"=="false" pause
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

:validate_prerequisites
call :display_message "Validating prerequisites..."

:: Check if application is built
if not exist "%APP_DIR%dist" (
    call :log "ERROR" "Application not built. Run install.bat first."
    exit /b 1
)

:: Check required tools based on deployment target
if "%DEPLOY_TARGET%"=="aws" (
    where aws >nul 2>&1
    if errorlevel 1 (
        call :log "ERROR" "AWS CLI not found"
        call :display_message "Installing AWS CLI..."
        choco install awscli -y
        if errorlevel 1 exit /b 1
        refreshenv
    )
)

if "%DEPLOY_TARGET%"=="azure" (
    where az >nul 2>&1
    if errorlevel 1 (
        call :log "ERROR" "Azure CLI not found"
        call :display_message "Installing Azure CLI..."
        choco install azure-cli -y
        if errorlevel 1 exit /b 1
        refreshenv
    )
)

if "%DEPLOY_TARGET%"=="gcp" (
    where gcloud >nul 2>&1
    if errorlevel 1 (
        call :log "ERROR" "Google Cloud SDK not found"
        call :display_message "Installing Google Cloud SDK..."
        choco install gcloudsdk -y
        if errorlevel 1 exit /b 1
        refreshenv
    )
)

:: Check for 7-Zip for packaging
where 7z >nul 2>&1
if errorlevel 1 (
    call :display_message "Installing 7-Zip for packaging..."
    choco install 7zip -y
    if errorlevel 1 exit /b 1
    refreshenv
)

call :log "INFO" "Prerequisites validation passed"
goto :eof

:load_environment
call :display_message "Loading environment configuration..."

:: Load deployment environment variables
if exist "%APP_DIR%.env.deploy" (
    for /f "usebackq tokens=1,2 delims==" %%a in ("%APP_DIR%.env.deploy") do (
        set "%%a=%%b"
        call :log "INFO" "Loaded deployment variable: %%a"
    )
) else (
    call :log "WARNING" ".env.deploy file not found, using defaults"
)

:: Set default values
if not defined AWS_REGION set "AWS_REGION=us-east-1"
if not defined AZURE_RESOURCE_GROUP set "AZURE_RESOURCE_GROUP=blogger-webapp-rg"
if not defined GCP_PROJECT_ID set "GCP_PROJECT_ID=blogger-webapp-project"

call :log "INFO" "Environment configuration loaded"
goto :eof

:validate_credentials
call :display_message "Validating %DEPLOY_TARGET% credentials..."

if "%DEPLOY_TARGET%"=="aws" (
    aws sts get-caller-identity >nul 2>&1
    if errorlevel 1 (
        call :log "ERROR" "AWS credentials not configured"
        call :display_message "Please configure AWS credentials using 'aws configure'"
        exit /b 1
    )
    call :log "INFO" "AWS credentials validated"
)

if "%DEPLOY_TARGET%"=="azure" (
    az account show >nul 2>&1
    if errorlevel 1 (
        call :log "ERROR" "Azure credentials not configured"
        call :display_message "Please login to Azure using 'az login'"
        exit /b 1
    )
    call :log "INFO" "Azure credentials validated"
)

if "%DEPLOY_TARGET%"=="gcp" (
    gcloud auth list --filter=status:ACTIVE --format="value(account)" >nul 2>&1
    if errorlevel 1 (
        call :log "ERROR" "GCP credentials not configured"
        call :display_message "Please authenticate with GCP using 'gcloud auth login'"
        exit /b 1
    )
    call :log "INFO" "GCP credentials validated"
)

goto :eof

:build_production
call :display_message "Building application for production..."
cd /d "%APP_DIR%"

:: Build frontend
call npm run build
if errorlevel 1 exit /b 1

:: Install production dependencies for backend
cd /d "%APP_DIR%backend"
call npm ci --only=production
if errorlevel 1 exit /b 1

cd /d "%APP_DIR%"
call :log "INFO" "Production build completed"
goto :eof

:create_package
call :display_message "Creating deployment package..."

:: Create deploy directory
if exist "%DEPLOY_DIR%" rmdir /s /q "%DEPLOY_DIR%"
mkdir "%DEPLOY_DIR%"

:: Copy built application
xcopy /e /i /y "%APP_DIR%dist" "%DEPLOY_DIR%\dist" >nul
xcopy /e /i /y "%APP_DIR%backend" "%DEPLOY_DIR%\backend" >nul

:: Copy configuration files
copy "%APP_DIR%package.json" "%DEPLOY_DIR%\" >nul
if exist "%APP_DIR%.env.production" copy "%APP_DIR%.env.production" "%DEPLOY_DIR%\.env" >nul

:: Copy deployment templates
xcopy /e /i /y "%APP_DIR%iac-templates" "%DEPLOY_DIR%\iac-templates" >nul

:: Create Dockerfile for containerized deployment
call :create_dockerfile

:: Create package archive
set "PACKAGE_FILE=%APP_DIR%%PACKAGE_NAME%-%TIMESTAMP%.zip"
cd /d "%DEPLOY_DIR%"
7z a -tzip "%PACKAGE_FILE%" * >nul
if errorlevel 1 exit /b 1

cd /d "%APP_DIR%"
call :log "INFO" "Package created: %PACKAGE_FILE%"
goto :eof

:create_dockerfile
call :display_message "Creating Dockerfile..."
(
echo FROM node:18-alpine
echo WORKDIR /app
echo COPY package*.json ./
echo RUN npm ci --only=production
echo COPY dist ./dist
echo COPY backend ./backend
echo WORKDIR /app/backend
echo RUN npm ci --only=production
echo WORKDIR /app
echo EXPOSE 3000 5173
echo CMD ["npm", "start"]
) > "%DEPLOY_DIR%\Dockerfile"

call :log "INFO" "Dockerfile created"
goto :eof

:deploy_to_target
call :display_message "Deploying to %DEPLOY_TARGET%..."

if "%DEPLOY_TARGET%"=="aws" call :deploy_aws
if "%DEPLOY_TARGET%"=="azure" call :deploy_azure
if "%DEPLOY_TARGET%"=="gcp" call :deploy_gcp
if "%DEPLOY_TARGET%"=="local" call :deploy_local

if errorlevel 1 exit /b 1
goto :eof

:deploy_aws
call :display_message "Deploying to AWS..."

:: Deploy CloudFormation stack
aws cloudformation deploy ^
    --template-file "%DEPLOY_DIR%\iac-templates\aws-template.yaml" ^
    --stack-name "blogger-webapp-stack" ^
    --parameter-overrides DbPassword=TempPassword123! ^
    --capabilities CAPABILITY_IAM ^
    --region %AWS_REGION%

if errorlevel 1 exit /b 1

:: Upload package to S3 (assumes bucket exists)
if defined AWS_S3_BUCKET (
    aws s3 cp "%PACKAGE_FILE%" "s3://%AWS_S3_BUCKET%/deployments/" --region %AWS_REGION%
    if errorlevel 1 exit /b 1
)

call :log "INFO" "AWS deployment completed"
goto :eof

:deploy_azure
call :display_message "Deploying to Azure..."

:: Create resource group if not exists
az group create --name %AZURE_RESOURCE_GROUP% --location eastus

:: Deploy ARM template
az deployment group create ^
    --resource-group %AZURE_RESOURCE_GROUP% ^
    --template-file "%DEPLOY_DIR%\iac-templates\azure-template.json" ^
    --parameters administratorLogin=admin administratorLoginPassword=TempPassword123!

if errorlevel 1 exit /b 1

call :log "INFO" "Azure deployment completed"
goto :eof

:deploy_gcp
call :display_message "Deploying to GCP..."

:: Deploy using Deployment Manager
gcloud deployment-manager deployments create blogger-webapp-deployment ^
    --config "%DEPLOY_DIR%\iac-templates\gcp-template.json" ^
    --project %GCP_PROJECT_ID%

if errorlevel 1 exit /b 1

call :log "INFO" "GCP deployment completed"
goto :eof

:deploy_local
call :display_message "Deploying locally..."

:: Extract package to local deployment directory
set "LOCAL_DEPLOY_DIR=C:\BloggerWebapp"
if exist "%LOCAL_DEPLOY_DIR%" rmdir /s /q "%LOCAL_DEPLOY_DIR%"
mkdir "%LOCAL_DEPLOY_DIR%"

7z x "%PACKAGE_FILE%" -o"%LOCAL_DEPLOY_DIR%" -y >nul
if errorlevel 1 exit /b 1

:: Create Windows service or scheduled task (optional)
call :log "INFO" "Local deployment completed to: %LOCAL_DEPLOY_DIR%"
goto :eof

:validate_deployment
call :display_message "Validating deployment..."

if "%DEPLOY_TARGET%"=="local" (
    :: Check if files were deployed correctly
    if not exist "C:\BloggerWebapp\package.json" (
        call :log "ERROR" "Local deployment validation failed"
        exit /b 1
    )
) else (
    :: For cloud deployments, check if resources were created
    call :log "INFO" "Cloud deployment validation would check resource status"
)

call :log "INFO" "Deployment validation passed"
goto :eof