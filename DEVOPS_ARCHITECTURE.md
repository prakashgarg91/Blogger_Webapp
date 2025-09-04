# DevOps Architecture & CI/CD Pipeline Design

## Executive Summary

This document outlines the comprehensive DevOps architecture for the Blogger Manager Webapp, designed to support continuous integration, deployment, monitoring, and operations across multi-cloud environments while maintaining high availability and security standards.

## 1. DevOps Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                      DevOps Architecture                        │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                   Development                             │ │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │ │
│  │  │     Git     │ │   Feature   │ │    Code     │        │ │
│  │  │   Workflow  │ │   Branches  │ │   Review    │        │ │
│  │  └─────────────┘ └─────────────┘ └─────────────┘        │ │
│  └───────────────────────────────────────────────────────────┘ │
│                              │                                 │
│  ┌───────────────────────────▼───────────────────────────────┐ │
│  │                 CI Pipeline                               │ │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │ │
│  │  │    Build    │ │    Test     │ │   Security  │        │ │
│  │  │   & Pack    │ │   & QA      │ │   Scanning  │        │ │
│  │  └─────────────┘ └─────────────┘ └─────────────┘        │ │
│  └───────────────────────────────────────────────────────────┘ │
│                              │                                 │
│  ┌───────────────────────────▼───────────────────────────────┐ │
│  │                CD Pipeline                                │ │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │ │
│  │  │   Deploy    │ │   Canary    │ │   Blue/     │        │ │
│  │  │    to Dev   │ │  Release    │ │   Green     │        │ │
│  │  └─────────────┘ └─────────────┘ └─────────────┘        │ │
│  └───────────────────────────────────────────────────────────┘ │
│                              │                                 │
│  ┌───────────────────────────▼───────────────────────────────┐ │
│  │              Operations                                   │ │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │ │
│  │  │ Monitoring  │ │   Logging   │ │  Incident   │        │ │
│  │  │ & Alerting  │ │ & Analysis  │ │  Response   │        │ │
│  │  └─────────────┘ └─────────────┘ └─────────────┘        │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## 2. Source Code Management & Git Workflow

### 2.1 Branching Strategy (GitFlow Enhanced)

```yaml
Branch Structure:
  main:
    - Production-ready code
    - Protected branch with required reviews
    - Auto-deployment to production
    - Semantic versioning tags
    
  develop:
    - Integration branch for features
    - Continuous deployment to development
    - Automated testing and quality gates
    - Pre-production testing environment
    
  feature/*:
    - Feature development branches
    - Branch naming: feature/TICKET-123-description
    - Automated feature branch deployments
    - Pull request-based integration
    
  hotfix/*:
    - Critical production fixes
    - Direct deployment capability
    - Automated rollback on failure
    - Emergency change process
    
  release/*:
    - Release preparation branches
    - Version bumping and changelog
    - Staging environment deployment
    - Release candidate testing
```

### 2.2 Repository Structure

```
blogger-webapp/
├── .github/
│   ├── workflows/                # GitHub Actions workflows
│   ├── ISSUE_TEMPLATE/          # Issue templates
│   └── pull_request_template.md # PR template
├── frontend/                    # React application
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── Dockerfile
├── backend/                     # Node.js API
│   ├── src/
│   ├── tests/
│   ├── package.json
│   └── Dockerfile
├── infrastructure/              # IaC and deployment
│   ├── terraform/
│   ├── kubernetes/
│   ├── helm/
│   └── docker-compose/
├── docs/                       # Documentation
├── scripts/                    # Build and deployment scripts
├── .env.example               # Environment template
├── docker-compose.yml         # Local development
└── README.md                  # Project documentation
```

### 2.3 Pull Request Process

```yaml
PR Requirements:
  - Minimum 2 approving reviews
  - All CI checks must pass
  - No merge conflicts
  - Up-to-date with target branch
  - Security scan approval
  - Performance impact assessment
  
Automated Checks:
  - Code style and linting
  - Unit test coverage > 80%
  - Security vulnerability scan
  - Docker image security scan
  - Documentation updates
  - Breaking change detection
  
Review Guidelines:
  - Code quality and best practices
  - Security considerations
  - Performance implications
  - Test coverage adequacy
  - Documentation completeness
```

## 3. CI/CD Pipeline Architecture

### 3.1 GitHub Actions Workflow

#### Main CI Pipeline
```yaml
name: CI Pipeline
on:
  push:
    branches: [ main, develop, 'feature/*' ]
  pull_request:
    branches: [ main, develop ]

env:
  NODE_VERSION: '18'
  DOCKER_REGISTRY: ghcr.io
  IMAGE_NAME: blogger-webapp

jobs:
  code-quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
          
      - name: Install dependencies
        run: npm ci
        
      - name: ESLint
        run: npm run lint
        
      - name: Prettier check
        run: npm run format:check
        
      - name: Type check
        run: npm run type-check

  security-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Run Snyk to check for vulnerabilities
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
        with:
          args: --severity-threshold=high
          
      - name: OWASP Dependency Check
        uses: dependency-check/Dependency-Check_Action@main
        with:
          project: 'blogger-webapp'
          path: '.'
          format: 'HTML'
          
      - name: SonarQube Scan
        uses: sonarqube-quality-gate-action@master
        env:
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}

  test-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
          cache-dependency-path: frontend/package-lock.json
          
      - name: Install dependencies
        working-directory: ./frontend
        run: npm ci
        
      - name: Run unit tests
        working-directory: ./frontend
        run: npm run test:coverage
        
      - name: Upload coverage to Codecov
        uses: codecov/codecov-action@v3
        with:
          file: ./frontend/coverage/lcov.info
          flags: frontend
          
      - name: Build frontend
        working-directory: ./frontend
        run: npm run build
        
      - name: Upload build artifacts
        uses: actions/upload-artifact@v3
        with:
          name: frontend-build
          path: frontend/dist

  test-backend:
    runs-on: ubuntu-latest
    services:
      mongodb:
        image: mongo:7
        ports:
          - 27017:27017
      redis:
        image: redis:7
        ports:
          - 6379:6379
      postgres:
        image: postgres:15
        ports:
          - 5432:5432
        env:
          POSTGRES_PASSWORD: test
          
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
          cache-dependency-path: backend/package-lock.json
          
      - name: Install dependencies
        working-directory: ./backend
        run: npm ci
        
      - name: Run unit tests
        working-directory: ./backend
        run: npm run test:coverage
        env:
          NODE_ENV: test
          MONGODB_URI: mongodb://localhost:27017/test
          REDIS_URL: redis://localhost:6379
          POSTGRES_URI: postgresql://postgres:test@localhost:5432/test
          
      - name: Run integration tests
        working-directory: ./backend
        run: npm run test:integration
        
      - name: Upload coverage to Codecov
        uses: codecov/codecov-action@v3
        with:
          file: ./backend/coverage/lcov.info
          flags: backend

  e2e-tests:
    runs-on: ubuntu-latest
    needs: [test-frontend, test-backend]
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          
      - name: Start test environment
        run: docker-compose -f docker-compose.test.yml up -d
        
      - name: Wait for services
        run: |
          timeout 300 bash -c 'until curl -f http://localhost:3001/health; do sleep 5; done'
          
      - name: Run E2E tests
        run: npm run test:e2e
        
      - name: Upload test results
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: e2e-test-results
          path: e2e-tests/results

  build-images:
    runs-on: ubuntu-latest
    needs: [code-quality, security-scan, test-frontend, test-backend]
    if: github.ref == 'refs/heads/main' || github.ref == 'refs/heads/develop'
    steps:
      - uses: actions/checkout@v4
      
      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3
        
      - name: Log in to Container Registry
        uses: docker/login-action@v3
        with:
          registry: ${{ env.DOCKER_REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
          
      - name: Extract metadata
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ env.DOCKER_REGISTRY }}/${{ github.repository }}
          tags: |
            type=ref,event=branch
            type=sha,prefix=sha-
            type=raw,value=latest,enable={{is_default_branch}}
            
      - name: Build and push frontend
        uses: docker/build-push-action@v5
        with:
          context: ./frontend
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
          
      - name: Build and push backend
        uses: docker/build-push-action@v5
        with:
          context: ./backend
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
          
      - name: Container security scan
        uses: anchore/scan-action@v3
        with:
          image: ${{ env.DOCKER_REGISTRY }}/${{ github.repository }}:latest
          fail-build: true
          severity-cutoff: high
```

### 3.2 Deployment Pipeline

#### Production Deployment Workflow
```yaml
name: Production Deployment
on:
  push:
    branches: [ main ]
    
env:
  KUBE_CONFIG_DATA: ${{ secrets.KUBE_CONFIG_DATA }}
  AWS_REGION: us-east-1
  
jobs:
  deploy-production:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v4
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ${{ env.AWS_REGION }}
          
      - name: Setup kubectl
        uses: azure/setup-kubectl@v3
        with:
          version: 'v1.28.0'
          
      - name: Configure kubeconfig
        run: |
          echo "${{ env.KUBE_CONFIG_DATA }}" | base64 -d > kubeconfig
          export KUBECONFIG=kubeconfig
          
      - name: Blue-Green Deployment
        run: |
          # Deploy to green environment
          kubectl apply -f kubernetes/green-deployment.yaml
          kubectl apply -f kubernetes/green-service.yaml
          
          # Wait for rollout to complete
          kubectl rollout status deployment/blogger-app-green -n production
          
          # Run smoke tests
          ./scripts/smoke-tests.sh green
          
          # Switch traffic to green
          kubectl patch service blogger-app-service -p '{"spec":{"selector":{"version":"green"}}}'
          
          # Verify traffic switch
          sleep 60
          ./scripts/health-check.sh production
          
          # Clean up blue deployment
          kubectl delete deployment blogger-app-blue -n production --ignore-not-found
          
      - name: Rollback on failure
        if: failure()
        run: |
          # Switch back to blue if it exists
          kubectl patch service blogger-app-service -p '{"spec":{"selector":{"version":"blue"}}}'
          kubectl delete deployment blogger-app-green -n production --ignore-not-found
          
      - name: Update deployment status
        uses: chrnorm/deployment-status@v2
        with:
          token: ${{ secrets.GITHUB_TOKEN }}
          state: ${{ job.status }}
          deployment-id: ${{ steps.deployment.outputs.deployment-id }}
```

### 3.3 Multi-Cloud Deployment Strategy

#### Terraform Deployment Pipeline
```yaml
name: Infrastructure Deployment
on:
  push:
    paths: 
      - 'infrastructure/**'
    branches: [ main, develop ]
    
jobs:
  terraform:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Terraform
        uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: 1.6.0
          
      - name: Configure Cloud Credentials
        env:
          AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
          AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          ARM_CLIENT_ID: ${{ secrets.ARM_CLIENT_ID }}
          ARM_CLIENT_SECRET: ${{ secrets.ARM_CLIENT_SECRET }}
          ARM_SUBSCRIPTION_ID: ${{ secrets.ARM_SUBSCRIPTION_ID }}
          ARM_TENANT_ID: ${{ secrets.ARM_TENANT_ID }}
          GOOGLE_CREDENTIALS: ${{ secrets.GOOGLE_CREDENTIALS }}
        run: echo "Credentials configured"
        
      - name: Terraform Format Check
        run: terraform fmt -check -recursive
        working-directory: ./infrastructure/terraform
        
      - name: Terraform Init
        run: terraform init
        working-directory: ./infrastructure/terraform
        
      - name: Terraform Plan
        run: terraform plan -out=tfplan
        working-directory: ./infrastructure/terraform
        env:
          TF_VAR_environment: ${{ github.ref == 'refs/heads/main' && 'prod' || 'dev' }}
          
      - name: Terraform Apply
        if: github.ref == 'refs/heads/main'
        run: terraform apply -auto-approve tfplan
        working-directory: ./infrastructure/terraform
        
      - name: Update Infrastructure Documentation
        run: |
          terraform-docs markdown table ./infrastructure/terraform > ./docs/infrastructure.md
          git add ./docs/infrastructure.md
          git commit -m "Update infrastructure documentation" || exit 0
          git push
```

## 4. Container Orchestration & Kubernetes

### 4.1 Kubernetes Deployment Configuration

#### Application Deployment
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: blogger-app
  namespace: production
  labels:
    app: blogger-app
    version: green
spec:
  replicas: 5
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 25%
      maxSurge: 25%
  selector:
    matchLabels:
      app: blogger-app
      version: green
  template:
    metadata:
      labels:
        app: blogger-app
        version: green
    spec:
      containers:
      - name: frontend
        image: ghcr.io/org/blogger-webapp-frontend:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: API_URL
          valueFrom:
            configMapKeyRef:
              name: app-config
              key: api-url
        resources:
          requests:
            cpu: 100m
            memory: 128Mi
          limits:
            cpu: 500m
            memory: 512Mi
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
          
      - name: backend
        image: ghcr.io/org/blogger-webapp-backend:latest
        ports:
        - containerPort: 3001
        env:
        - name: NODE_ENV
          value: "production"
        - name: MONGODB_URI
          valueFrom:
            secretKeyRef:
              name: database-secrets
              key: mongodb-uri
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: jwt-secret
        resources:
          requests:
            cpu: 200m
            memory: 256Mi
          limits:
            cpu: 1000m
            memory: 1Gi
        livenessProbe:
          httpGet:
            path: /api/health
            port: 3001
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /api/ready
            port: 3001
          initialDelaySeconds: 10
          periodSeconds: 5
```

#### Service Configuration
```yaml
apiVersion: v1
kind: Service
metadata:
  name: blogger-app-service
  namespace: production
spec:
  selector:
    app: blogger-app
    version: green
  ports:
  - name: frontend
    port: 80
    targetPort: 3000
  - name: backend
    port: 8080
    targetPort: 3001
  type: ClusterIP
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: blogger-app-ingress
  namespace: production
  annotations:
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    nginx.ingress.kubernetes.io/use-regex: "true"
    nginx.ingress.kubernetes.io/rewrite-target: /$2
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
spec:
  tls:
  - hosts:
    - blogmanager.com
    - api.blogmanager.com
    secretName: blogmanager-tls
  rules:
  - host: blogmanager.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: blogger-app-service
            port:
              number: 80
  - host: api.blogmanager.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: blogger-app-service
            port:
              number: 8080
```

### 4.2 Helm Charts

#### Chart Structure
```
helm-charts/
├── blogger-app/
│   ├── Chart.yaml
│   ├── values.yaml
│   ├── values-dev.yaml
│   ├── values-staging.yaml
│   ├── values-prod.yaml
│   └── templates/
│       ├── deployment.yaml
│       ├── service.yaml
│       ├── ingress.yaml
│       ├── configmap.yaml
│       ├── secrets.yaml
│       ├── hpa.yaml
│       └── servicemonitor.yaml
```

#### Values Configuration
```yaml
# values-prod.yaml
replicaCount: 5

image:
  frontend:
    repository: ghcr.io/org/blogger-webapp-frontend
    tag: "latest"
    pullPolicy: IfNotPresent
  backend:
    repository: ghcr.io/org/blogger-webapp-backend
    tag: "latest"
    pullPolicy: IfNotPresent

service:
  type: ClusterIP
  frontend:
    port: 80
    targetPort: 3000
  backend:
    port: 8080
    targetPort: 3001

ingress:
  enabled: true
  className: "nginx"
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
  hosts:
    - host: blogmanager.com
      paths:
        - path: /
          pathType: Prefix
          service: frontend
    - host: api.blogmanager.com
      paths:
        - path: /
          pathType: Prefix
          service: backend
  tls:
    - secretName: blogmanager-tls
      hosts:
        - blogmanager.com
        - api.blogmanager.com

resources:
  frontend:
    limits:
      cpu: 500m
      memory: 512Mi
    requests:
      cpu: 100m
      memory: 128Mi
  backend:
    limits:
      cpu: 1000m
      memory: 1Gi
    requests:
      cpu: 200m
      memory: 256Mi

autoscaling:
  enabled: true
  minReplicas: 5
  maxReplicas: 50
  targetCPUUtilizationPercentage: 70
  targetMemoryUtilizationPercentage: 80

config:
  nodeEnv: production
  logLevel: info
  apiUrl: https://api.blogmanager.com
  
secrets:
  mongodbUri: ""
  jwtSecret: ""
  googleClientId: ""
  geminiApiKey: ""
```

## 5. Monitoring & Observability

### 5.1 Prometheus & Grafana Stack

#### Prometheus Configuration
```yaml
# prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - "/etc/prometheus/alerts/*.yml"

scrape_configs:
  - job_name: 'kubernetes-apiservers'
    kubernetes_sd_configs:
    - role: endpoints
    scheme: https
    tls_config:
      ca_file: /var/run/secrets/kubernetes.io/serviceaccount/ca.crt
    bearer_token_file: /var/run/secrets/kubernetes.io/serviceaccount/token
    relabel_configs:
    - source_labels: [__meta_kubernetes_namespace, __meta_kubernetes_service_name, __meta_kubernetes_endpoint_port_name]
      action: keep
      regex: default;kubernetes;https

  - job_name: 'blogger-app'
    kubernetes_sd_configs:
    - role: endpoints
    relabel_configs:
    - source_labels: [__meta_kubernetes_service_annotation_prometheus_io_scrape]
      action: keep
      regex: true
    - source_labels: [__meta_kubernetes_service_annotation_prometheus_io_path]
      action: replace
      target_label: __metrics_path__
      regex: (.+)

  - job_name: 'node-exporter'
    kubernetes_sd_configs:
    - role: endpoints
    relabel_configs:
    - source_labels: [__meta_kubernetes_endpoints_name]
      regex: 'node-exporter'
      action: keep

alerting:
  alertmanagers:
  - static_configs:
    - targets:
      - alertmanager:9093
```

#### Alert Rules
```yaml
# alerts/blogger-app.yml
groups:
- name: blogger-app
  rules:
  - alert: HighErrorRate
    expr: rate(http_requests_total{job="blogger-app",code=~"5.."}[5m]) > 0.1
    for: 5m
    labels:
      severity: critical
    annotations:
      summary: "High error rate detected"
      description: "Error rate is {{ $value }} errors per second"

  - alert: HighResponseTime
    expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket{job="blogger-app"}[5m])) > 1
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "High response time detected"
      description: "95th percentile response time is {{ $value }} seconds"

  - alert: DatabaseConnectionPoolHigh
    expr: mongodb_connection_pool_current_checked_out / mongodb_connection_pool_max_pool_size > 0.8
    for: 2m
    labels:
      severity: warning
    annotations:
      summary: "Database connection pool usage high"
      description: "Connection pool usage is {{ $value }}%"

  - alert: PodCrashLooping
    expr: rate(kube_pod_container_status_restarts_total[15m]) > 0
    for: 5m
    labels:
      severity: critical
    annotations:
      summary: "Pod is crash looping"
      description: "Pod {{ $labels.pod }} is crash looping"
```

#### Grafana Dashboards
```json
{
  "dashboard": {
    "title": "Blogger App Performance",
    "panels": [
      {
        "title": "Request Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_requests_total{job=\"blogger-app\"}[5m])",
            "legendFormat": "{{method}} {{status}}"
          }
        ]
      },
      {
        "title": "Response Time",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket{job=\"blogger-app\"}[5m]))",
            "legendFormat": "95th percentile"
          },
          {
            "expr": "histogram_quantile(0.50, rate(http_request_duration_seconds_bucket{job=\"blogger-app\"}[5m]))",
            "legendFormat": "50th percentile"
          }
        ]
      },
      {
        "title": "Error Rate",
        "type": "singlestat",
        "targets": [
          {
            "expr": "rate(http_requests_total{job=\"blogger-app\",code=~\"5..\"}[5m])",
            "legendFormat": "Error Rate"
          }
        ]
      },
      {
        "title": "Active Users",
        "type": "graph",
        "targets": [
          {
            "expr": "active_user_sessions",
            "legendFormat": "Active Sessions"
          }
        ]
      }
    ]
  }
}
```

### 5.2 Logging Stack (ELK)

#### Elasticsearch Configuration
```yaml
# elasticsearch.yml
cluster.name: blogger-logs
node.name: es-node-1
network.host: 0.0.0.0
discovery.seed_hosts: ["es-node-1", "es-node-2", "es-node-3"]
cluster.initial_master_nodes: ["es-node-1", "es-node-2", "es-node-3"]

# Index templates
index.number_of_shards: 3
index.number_of_replicas: 1
index.refresh_interval: 5s

# Retention policy
index.lifecycle.name: blogger-logs-policy
index.lifecycle.rollover_alias: blogger-logs

# Security
xpack.security.enabled: true
xpack.security.authc.realms.native.native1.order: 0
```

#### Logstash Pipeline
```ruby
# logstash.conf
input {
  beats {
    port => 5044
  }
}

filter {
  if [kubernetes][container][name] == "blogger-app" {
    json {
      source => "message"
    }
    
    date {
      match => [ "timestamp", "ISO8601" ]
    }
    
    mutate {
      add_field => { "service" => "%{[kubernetes][container][name]}" }
      add_field => { "environment" => "%{[kubernetes][namespace]}" }
    }
    
    if [level] == "ERROR" {
      mutate {
        add_tag => [ "error" ]
      }
    }
    
    if [message] =~ /performance/ {
      mutate {
        add_tag => [ "performance" ]
      }
    }
  }
}

output {
  elasticsearch {
    hosts => ["elasticsearch:9200"]
    index => "blogger-logs-%{+YYYY.MM.dd}"
    template_name => "blogger-logs"
    template => "/usr/share/logstash/templates/blogger-logs.json"
    template_overwrite => true
  }
  
  if "error" in [tags] {
    http {
      url => "https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXXXXXX"
      http_method => "post"
      content_type => "application/json"
      format => "json"
      mapping => {
        "text" => "Error detected: %{message}"
        "channel" => "#alerts"
        "username" => "logstash"
      }
    }
  }
}
```

#### Filebeat Configuration
```yaml
# filebeat.yml
filebeat.inputs:
- type: container
  paths:
    - '/var/lib/docker/containers/*/*.log'
  processors:
    - add_kubernetes_metadata:
        in_cluster: true
        default_indexers.enabled: false
        default_matchers.enabled: false
        indexers:
          - container:
        matchers:
          - logs_path:
              logs_path: "/var/lib/docker/containers/"

output.logstash:
  hosts: ["logstash:5044"]

setup.kibana:
  host: "kibana:5601"

logging.level: info
logging.to_files: true
logging.files:
  path: /var/log/filebeat
  name: filebeat
  keepfiles: 7
  permissions: 0644
```

## 6. Incident Response & Operations

### 6.1 Incident Response Procedures

#### Automated Incident Detection
```yaml
# Alert Manager Configuration
global:
  smtp_smarthost: 'localhost:587'
  smtp_from: 'alerts@blogmanager.com'

route:
  group_by: ['alertname']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 1h
  receiver: 'web.hook'
  routes:
  - match:
      severity: critical
    receiver: 'pagerduty'
  - match:
      severity: warning
    receiver: 'slack'

receivers:
- name: 'pagerduty'
  pagerduty_configs:
  - service_key: 'YOUR_PAGERDUTY_SERVICE_KEY'
    description: '{{ range .Alerts }}{{ .Annotations.summary }}{{ end }}'

- name: 'slack'
  slack_configs:
  - api_url: 'YOUR_SLACK_WEBHOOK_URL'
    channel: '#alerts'
    text: '{{ range .Alerts }}{{ .Annotations.summary }}{{ end }}'

- name: 'web.hook'
  webhook_configs:
  - url: 'http://incident-manager:8080/alerts'
```

#### Runbook Automation
```python
# incident_response.py
import logging
from kubernetes import client, config
from prometheus_api_client import PrometheusConnect

class IncidentResponder:
    def __init__(self):
        config.load_incluster_config()
        self.k8s_apps = client.AppsV1Api()
        self.k8s_core = client.CoreV1Api()
        self.prometheus = PrometheusConnect()
        
    def handle_high_memory_usage(self, namespace, deployment):
        """Auto-scale deployment for high memory usage"""
        logging.info(f"Handling high memory usage for {deployment}")
        
        # Get current deployment
        current_deployment = self.k8s_apps.read_namespaced_deployment(
            name=deployment, namespace=namespace
        )
        
        # Increase replica count
        current_replicas = current_deployment.spec.replicas
        new_replicas = min(current_replicas * 2, 20)  # Max 20 replicas
        
        current_deployment.spec.replicas = new_replicas
        
        # Update deployment
        self.k8s_apps.patch_namespaced_deployment(
            name=deployment,
            namespace=namespace,
            body=current_deployment
        )
        
        logging.info(f"Scaled {deployment} from {current_replicas} to {new_replicas} replicas")
        
    def handle_database_connection_issues(self):
        """Restart database connection pools"""
        logging.info("Handling database connection issues")
        
        # Restart backend pods to refresh connections
        self.k8s_apps.delete_collection_namespaced_pod(
            namespace="production",
            label_selector="app=blogger-app,tier=backend"
        )
        
        logging.info("Restarted backend pods to refresh database connections")
        
    def handle_high_error_rate(self, service):
        """Switch traffic to healthy instances"""
        logging.info(f"Handling high error rate for {service}")
        
        # Get error rate per pod
        query = f'rate(http_requests_total{{job="{service}",code=~"5.."}}[5m]) by (pod)'
        error_rates = self.prometheus.custom_query(query)
        
        # Identify unhealthy pods
        unhealthy_pods = []
        for metric in error_rates:
            if float(metric['value'][1]) > 0.1:  # More than 10% error rate
                unhealthy_pods.append(metric['metric']['pod'])
        
        # Remove unhealthy pods from service
        for pod in unhealthy_pods:
            self.k8s_core.delete_namespaced_pod(
                name=pod,
                namespace="production"
            )
            logging.info(f"Removed unhealthy pod: {pod}")
```

### 6.2 Backup and Disaster Recovery

#### Database Backup Strategy
```bash
#!/bin/bash
# backup.sh - Automated database backup script

set -euo pipefail

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"
S3_BUCKET="blogger-backups"

# MongoDB Backup
echo "Starting MongoDB backup..."
mongodump --uri "$MONGODB_URI" --out "$BACKUP_DIR/mongodb_$TIMESTAMP"
tar -czf "$BACKUP_DIR/mongodb_$TIMESTAMP.tar.gz" -C "$BACKUP_DIR" "mongodb_$TIMESTAMP"
rm -rf "$BACKUP_DIR/mongodb_$TIMESTAMP"

# PostgreSQL Backup
echo "Starting PostgreSQL backup..."
pg_dump "$POSTGRES_URI" > "$BACKUP_DIR/postgres_$TIMESTAMP.sql"
gzip "$BACKUP_DIR/postgres_$TIMESTAMP.sql"

# Redis Backup
echo "Starting Redis backup..."
redis-cli --rdb "$BACKUP_DIR/redis_$TIMESTAMP.rdb"
gzip "$BACKUP_DIR/redis_$TIMESTAMP.rdb"

# Upload to S3
echo "Uploading backups to S3..."
aws s3 sync "$BACKUP_DIR" "s3://$S3_BUCKET/$(date +%Y/%m/%d)/" \
    --exclude "*" \
    --include "*_$TIMESTAMP.*" \
    --storage-class STANDARD_IA

# Cleanup local files older than 7 days
find "$BACKUP_DIR" -name "*_*.tar.gz" -mtime +7 -delete
find "$BACKUP_DIR" -name "*_*.sql.gz" -mtime +7 -delete
find "$BACKUP_DIR" -name "*_*.rdb.gz" -mtime +7 -delete

echo "Backup completed successfully"
```

#### Disaster Recovery Automation
```yaml
# disaster-recovery.yml - Kubernetes CronJob for DR testing
apiVersion: batch/v1
kind: CronJob
metadata:
  name: disaster-recovery-test
  namespace: system
spec:
  schedule: "0 2 * * 0"  # Weekly on Sunday at 2 AM
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: dr-test
            image: blogger-webapp/dr-tools:latest
            env:
            - name: AWS_ACCESS_KEY_ID
              valueFrom:
                secretKeyRef:
                  name: aws-credentials
                  key: access-key-id
            - name: AWS_SECRET_ACCESS_KEY
              valueFrom:
                secretKeyRef:
                  name: aws-credentials
                  key: secret-access-key
            command:
            - /bin/bash
            - -c
            - |
              echo "Starting disaster recovery test..."
              
              # Test backup restore
              ./scripts/test-backup-restore.sh
              
              # Test cross-region failover
              ./scripts/test-failover.sh
              
              # Validate data integrity
              ./scripts/validate-data.sh
              
              # Send results to monitoring
              curl -X POST https://api.blogmanager.com/internal/dr-test \
                -H "Authorization: Bearer $DR_TEST_TOKEN" \
                -d '{"status":"completed","timestamp":"'$(date -u +%Y-%m-%dT%H:%M:%SZ)'"}'
              
              echo "Disaster recovery test completed"
          restartPolicy: OnFailure
```

This comprehensive DevOps architecture ensures reliable, scalable, and secure operations for the Blogger Manager Webapp across multi-cloud environments with automated incident response and disaster recovery capabilities.