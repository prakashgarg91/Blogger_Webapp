# Centralized Configuration Management Architecture

## Overview
This system enables administrators to dynamically configure all backend services through a secure web interface with:
- Real-time validation
- Version history
- Role-based access control
- Audit logging
- Visual monitoring

## Architecture Diagram
```mermaid
graph TD
    A[Admin UI] --> B[Configuration Service]
    B --> C[Validation Engine]
    B --> D[Audit Logger]
    B --> E[Versioning System]
    C --> F[Backend Services]
    D --> G[Audit Database]
    E --> H[Version Store]
    F --> I[Runtime Configuration]
```

## Core Components

### 1. Configuration Service (`backend/services/configurationService.js`)
- Central hub for all configuration operations
- REST API endpoints:
  - `GET /config` - Retrieve current configuration
  - `POST /config` - Update configuration (with validation)
  - `GET /config/history` - View version history
  - `POST /config/rollback/:version` - Rollback to previous version

### 2. Validation Engine (`backend/services/validationEngine.js`)
- Real-time validation using JSON Schema
- Pre-deployment checks:
```javascript
function validateConfig(config) {
  const schema = {
    type: 'object',
    properties: {
      // Define validation rules per service
    },
    required: ['serviceName', 'environment']
  };
  return ajv.validate(schema, config);
}
```

### 3. Versioning System (`backend/services/versioningService.js`)
- Git-like version control for configurations:
```javascript
class ConfigVersioning {
  commit(config, user) {
    const version = generateHash(config);
    storeVersion(version, config, user);
    return version;
  }
}
```

### 4. Audit Logger (`backend/services/auditLogger.js`)
- Tracks all configuration changes:
```javascript
function logChange(user, action, target, prevState, newState) {
  const entry = {
    timestamp: new Date().toISOString(),
    user,
    action,
    target,
    changes: diff(prevState, newState)
  };
  auditDB.insert(entry);
}
```

### 5. RBAC Middleware (`backend/middleware/rbac.js`)
```javascript
function configAccessControl(req, res, next) {
  const userRole = req.user.role;
  
  if (req.method === 'GET' && !['admin', 'operator'].includes(userRole)) {
    return res.status(403).json({ error: 'Insufficient permissions' });
  }
  
  if (req.method === 'POST' && userRole !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  
  next();
}
```

## Frontend Components

### Configuration Dashboard (`src/components/ConfigDashboard.jsx`)
- Visual monitoring of configuration states
- Environment comparison view
- Health status indicators

### Version History Viewer (`src/components/ConfigHistory.jsx`)
- Timeline of configuration changes
- Diff viewer between versions
- Rollback capability

### Audit Trail (`src/components/AuditTrail.jsx`)
- Filterable log of all configuration changes
- User action tracking
- Change impact analysis

## Data Flow
1. Admin submits configuration change via UI
2. Configuration Service validates change via Validation Engine
3. On validation success:
   - Versioning System commits new version
   - Audit Logger records change
   - Configuration deployed to target services
4. Services acknowledge configuration update
5. UI updates with new configuration state

## Security Measures
- JWT authentication for all config endpoints
- Role-based access control (RBAC)
- Configuration data encryption at rest
- Audit trail integrity checks
- Rate limiting on configuration API

## Monitoring
- Real-time dashboard showing:
  - Configuration version distribution
  - Environment synchronization status
  - Recent changes
  - Validation error rates