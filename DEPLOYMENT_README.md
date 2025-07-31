# Blogger Webapp - One-Click Deployment Guide

This project includes three comprehensive batch scripts for Windows that enable one-click installation, running, and deployment of the Blogger Webapp.

## Prerequisites

- **Windows 10 or later**
- **PowerShell 5.1 or later** (included with Windows 10+)
- **Administrator privileges** (for installation)
- **Internet connection** (for dependency downloads)

## Quick Start

### 1. Installation
```batch
# Run as Administrator
install.bat

# Silent installation (no prompts)
install.bat /silent
```

### 2. Running the Application
```batch
# Standard mode
run.bat

# Silent mode
run.bat /silent
```

### 3. Deployment
```batch
# Local deployment
deploy.bat local

# Cloud deployment
deploy.bat aws
deploy.bat azure
deploy.bat gcp

# Silent deployment
deploy.bat aws /silent
```

## Detailed Script Documentation

### install.bat
**Purpose**: Automatically installs all dependencies and prerequisites

**Features**:
- Checks administrator privileges and system requirements
- Installs Chocolatey package manager
- Installs Node.js, Python, Git via Chocolatey
- Installs npm dependencies for frontend and backend
- Builds the application for production
- Comprehensive error handling with exit codes

**Error Codes**:
- `1`: Administrator privileges required
- `2`: Internet connection required  
- `3`: Windows 10+ required
- `4`: PowerShell 5.1+ required
- `5`: Chocolatey installation failed
- `6`: Node.js installation failed
- `7`: Python installation failed
- `8`: Git installation failed
- `9`: Dependency installation failed
- `10`: Application build failed

**Logs**: All operations logged to `deployment.log`

### run.bat
**Purpose**: Launches the application with pre-configured environment settings

**Features**:
- Validates installation completeness
- Sets up environment variables from `.env` files
- Checks port availability (default: 3000 for backend, 5173 for frontend)
- Starts backend and frontend services in background
- Monitors service health and auto-restarts if needed
- Graceful shutdown handling

**Default Ports**:
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000`

**Environment Variables** (from `.env` file):
- `NODE_ENV`: Runtime environment (development/production)
- `FRONTEND_PORT`: Frontend service port
- `BACKEND_PORT`: Backend service port

### deploy.bat
**Purpose**: Packages and deploys application to various targets

**Features**:
- Supports multiple deployment targets: AWS, Azure, GCP, Local
- Automatic cloud CLI installation and configuration validation
- Creates production builds and deployment packages
- Infrastructure-as-Code deployment using templates
- Post-deployment validation checks
- Secure credential management via environment variables

**Deployment Targets**:
- `local`: Deploys to `C:\BloggerWebapp`
- `aws`: Deploys using CloudFormation to AWS
- `azure`: Deploys using ARM templates to Azure
- `gcp`: Deploys using Deployment Manager to GCP

**Cloud Prerequisites**:
- **AWS**: AWS CLI configured with credentials (`aws configure`)
- **Azure**: Azure CLI authenticated (`az login`)
- **GCP**: Google Cloud SDK authenticated (`gcloud auth login`)

## Configuration Files

### .env.deploy
Contains deployment-specific environment variables:

```bash
# AWS Configuration
AWS_REGION=us-east-1
AWS_S3_BUCKET=blogger-webapp-deployments

# Azure Configuration  
AZURE_RESOURCE_GROUP=blogger-webapp-rg
AZURE_LOCATION=eastus

# GCP Configuration
GCP_PROJECT_ID=blogger-webapp-project
GCP_REGION=us-central1

# Application Configuration
NODE_ENV=production
FRONTEND_PORT=5173
BACKEND_PORT=3000
```

### Infrastructure Templates
Located in `iac-templates/`:
- `aws-template.yaml`: CloudFormation template for AWS
- `azure-template.json`: ARM template for Azure
- `gcp-template.json`: Deployment Manager template for GCP

## Logging and Monitoring

All scripts log to `deployment.log` with timestamps and severity levels:

```
[2025-01-31 15:30:00] [INFO] Starting installation...
[2025-01-31 15:30:05] [ERROR] Node.js installation failed
[2025-01-31 15:30:10] [WARNING] Backend service appears down
```

**Log Levels**:
- `INFO`: General information
- `WARNING`: Non-critical issues
- `ERROR`: Critical failures

## Security Best Practices

1. **Credentials**: Never hardcode credentials in scripts
2. **Environment Variables**: Use `.env.deploy` for sensitive configuration
3. **Permissions**: Scripts require admin privileges only for installation
4. **Validation**: All cloud credentials validated before deployment
5. **Cleanup**: Temporary files and sensitive data cleaned up on exit

## Troubleshooting

### Common Issues

**Installation fails with "Access Denied"**
- Solution: Run `install.bat` as Administrator

**Port already in use errors**
- Solution: Check running services with `netstat -an | findstr ":3000"`
- Kill conflicting processes before running

**Cloud deployment authentication errors**
- AWS: Run `aws configure` to set credentials
- Azure: Run `az login` to authenticate
- GCP: Run `gcloud auth login` to authenticate

**Build failures**
- Ensure Node.js and npm are properly installed
- Clear node_modules and reinstall: `npm ci`

### Advanced Configuration

**Custom Ports**
Modify `.env` file:
```bash
FRONTEND_PORT=8080
BACKEND_PORT=3001
```

**Custom Deployment Location**
Modify `deploy.bat` LOCAL_DEPLOY_DIR variable:
```batch
set "LOCAL_DEPLOY_DIR=D:\MyWebapp"
```

**Silent Execution**
All scripts support `/silent` flag for automation:
```batch
install.bat /silent && run.bat /silent
```

## Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   install.bat   │───▶│    run.bat      │───▶│   deploy.bat    │
│                 │    │                 │    │                 │
│ • Dependencies  │    │ • Start Services│    │ • Package App   │
│ • Prerequisites │    │ • Monitor Health│    │ • Deploy Cloud  │
│ • Build App     │    │ • Handle Signals│    │ • Validate      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Support and Maintenance

- **Logs**: Check `deployment.log` for detailed operation history
- **Updates**: Re-run `install.bat` to update dependencies
- **Cleanup**: Delete `node_modules` and re-install if issues persist
- **Monitoring**: Use built-in health checks at `/health` endpoint

## License and Contributing

This deployment solution is part of the Blogger Webapp project. Modify scripts as needed for your specific requirements while maintaining the logging and error handling patterns.