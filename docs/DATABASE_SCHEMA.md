# Database Schema & Data Model Design

## Overview

This document defines the comprehensive database schema for the Blogger Manager Webapp enterprise architecture. The design supports multiple database systems optimized for different data types and access patterns.

## Database Distribution Strategy

```
┌─────────────────────────────────────────────────────────────────┐
│                    Database Distribution                         │
│                                                                 │
│  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐        │
│  │   MongoDB     │ │ PostgreSQL    │ │    Redis      │        │
│  │  (Document)   │ │ (Relational)  │ │  (Cache/KV)   │        │
│  │               │ │               │ │               │        │
│  │• Blog Posts   │ │• Users        │ │• Sessions     │        │
│  │• Configs      │ │• Analytics    │ │• Cache        │        │
│  │• Media Meta   │ │• Audit Logs   │ │• Job Queues   │        │
│  │• AI Models    │ │• Billing      │ │• Rate Limits  │        │
│  └───────────────┘ └───────────────┘ └───────────────┘        │
│                                                                 │
│  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐        │
│  │   InfluxDB    │ │ Elasticsearch │ │ Object Store  │        │
│  │ (Time Series) │ │ (Full Text)   │ │   (Files)     │        │
│  │               │ │               │ │               │        │
│  │• Metrics      │ │• Search Index │ │• Images       │        │
│  │• Performance  │ │• Logs         │ │• Documents    │        │
│  │• Events       │ │• Content      │ │• Backups      │        │
│  └───────────────┘ └───────────────┘ └───────────────┘        │
└─────────────────────────────────────────────────────────────────┘
```

## MongoDB Schema Design

### Core Collections

#### 1. blog_posts Collection
```json
{
  "_id": "ObjectId",
  "userId": "string",
  "blogId": "string", 
  "title": "string",
  "content": "string",
  "excerpt": "string",
  "status": "draft|scheduled|published|archived",
  "slug": "string",
  "tags": ["string"],
  "categories": ["string"],
  "seo": {
    "metaTitle": "string",
    "metaDescription": "string",
    "focusKeyword": "string",
    "ogImage": "string",
    "canonicalUrl": "string"
  },
  "scheduling": {
    "publishDate": "ISODate",
    "timezone": "string",
    "autoPublish": "boolean"
  },
  "analytics": {
    "views": "number",
    "shares": "number",
    "comments": "number",
    "engagementScore": "number",
    "lastAnalyzed": "ISODate"
  },
  "ai": {
    "generated": "boolean",
    "model": "string",
    "prompt": "string",
    "confidence": "number",
    "suggestions": ["string"]
  },
  "versions": [{
    "version": "number",
    "content": "string",
    "author": "string",
    "timestamp": "ISODate",
    "changes": "string"
  }],
  "media": [{
    "type": "image|video|document",
    "url": "string",
    "alt": "string",
    "caption": "string",
    "metadata": "object"
  }],
  "createdAt": "ISODate",
  "updatedAt": "ISODate",
  "publishedAt": "ISODate"
}
```

**Indexes:**
```javascript
// Compound index for user queries
db.blog_posts.createIndex({ "userId": 1, "blogId": 1, "status": 1 })

// Text search index
db.blog_posts.createIndex({ 
  "title": "text", 
  "content": "text", 
  "tags": "text" 
})

// Scheduling queries
db.blog_posts.createIndex({ 
  "scheduling.publishDate": 1, 
  "status": 1 
})

// Analytics sorting
db.blog_posts.createIndex({ 
  "analytics.engagementScore": -1,
  "publishedAt": -1 
})
```

#### 2. automation_configs Collection
```json
{
  "_id": "ObjectId",
  "userId": "string",
  "name": "string",
  "type": "content_generation|scheduling|seo_optimization|social_media",
  "status": "active|paused|disabled",
  "triggers": {
    "schedule": "string", // cron expression
    "events": ["string"], // event types
    "conditions": [{
      "field": "string",
      "operator": "string",
      "value": "any"
    }]
  },
  "actions": [{
    "type": "string",
    "parameters": "object",
    "order": "number"
  }],
  "aiConfig": {
    "model": "gemini|perplexity",
    "temperature": "number",
    "maxTokens": "number",
    "systemPrompt": "string"
  },
  "integrations": [{
    "service": "string",
    "config": "object",
    "credentials": "string" // encrypted reference
  }],
  "performance": {
    "successRate": "number",
    "avgExecutionTime": "number",
    "lastRun": "ISODate",
    "nextRun": "ISODate",
    "totalRuns": "number",
    "errors": "number"
  },
  "createdAt": "ISODate",
  "updatedAt": "ISODate"
}
```

#### 3. user_profiles Collection
```json
{
  "_id": "ObjectId",
  "authId": "string", // From identity provider
  "email": "string",
  "profile": {
    "name": "string",
    "avatar": "string",
    "bio": "string",
    "website": "string",
    "location": "string",
    "timezone": "string"
  },
  "preferences": {
    "theme": "light|dark|auto",
    "language": "string",
    "notifications": {
      "email": "boolean",
      "push": "boolean",
      "frequency": "immediate|daily|weekly"
    },
    "privacy": {
      "profilePublic": "boolean",
      "analyticsSharing": "boolean",
      "marketingEmails": "boolean"
    }
  },
  "subscription": {
    "plan": "free|pro|enterprise",
    "status": "active|cancelled|expired",
    "startDate": "ISODate",
    "endDate": "ISODate",
    "features": ["string"]
  },
  "integrations": [{
    "service": "google|facebook|twitter",
    "connected": "boolean",
    "credentials": "string", // encrypted
    "permissions": ["string"],
    "lastSync": "ISODate"
  }],
  "usage": {
    "apiCalls": "number",
    "storageUsed": "number",
    "bandwidth": "number",
    "resetDate": "ISODate"
  },
  "createdAt": "ISODate",
  "updatedAt": "ISODate",
  "lastLogin": "ISODate"
}
```

### Sharding Strategy

```javascript
// Shard key configuration for MongoDB
sh.shardCollection("blogger.blog_posts", { "userId": 1, "blogId": 1 })
sh.shardCollection("blogger.automation_configs", { "userId": 1 })
sh.shardCollection("blogger.user_profiles", { "_id": "hashed" })

// Shard distribution
// Shard 1: Users with userId starting A-H
// Shard 2: Users with userId starting I-P  
// Shard 3: Users with userId starting Q-Z
```

## PostgreSQL Schema Design

### Core Tables

#### 1. users Table
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_id VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    email_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) DEFAULT 'active',
    
    -- Profile information stored as JSONB for flexibility
    profile JSONB DEFAULT '{}',
    preferences JSONB DEFAULT '{}',
    
    -- Subscription information
    subscription_plan VARCHAR(50) DEFAULT 'free',
    subscription_status VARCHAR(50) DEFAULT 'active',
    subscription_start DATE,
    subscription_end DATE,
    
    -- Usage tracking
    monthly_api_calls INTEGER DEFAULT 0,
    monthly_storage_bytes BIGINT DEFAULT 0,
    usage_reset_date DATE DEFAULT CURRENT_DATE
);

-- Indexes
CREATE INDEX idx_users_auth_id ON users(auth_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_subscription ON users(subscription_plan, subscription_status);
CREATE INDEX idx_users_profile ON users USING GIN(profile);
```

#### 2. user_sessions Table
```sql
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    refresh_token VARCHAR(255) UNIQUE,
    device_info JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_accessed TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE
);

-- Partitioning by month for efficient cleanup
CREATE TABLE user_sessions_y2024m01 PARTITION OF user_sessions
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

-- Indexes
CREATE INDEX idx_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_sessions_user ON user_sessions(user_id);
CREATE INDEX idx_sessions_expires ON user_sessions(expires_at);
```

#### 3. content_analytics Table
```sql
CREATE TABLE content_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    blog_id VARCHAR(255) NOT NULL,
    post_id VARCHAR(255) NOT NULL,
    
    -- Analytics metrics
    views INTEGER DEFAULT 0,
    unique_views INTEGER DEFAULT 0,
    shares INTEGER DEFAULT 0,
    comments INTEGER DEFAULT 0,
    likes INTEGER DEFAULT 0,
    engagement_score DECIMAL(5,2) DEFAULT 0,
    
    -- SEO metrics
    search_impressions INTEGER DEFAULT 0,
    search_clicks INTEGER DEFAULT 0,
    search_ctr DECIMAL(5,2) DEFAULT 0,
    avg_search_position DECIMAL(5,2),
    
    -- Performance metrics
    page_load_time INTEGER, -- milliseconds
    bounce_rate DECIMAL(5,2),
    time_on_page INTEGER, -- seconds
    
    -- Temporal data
    date DATE NOT NULL,
    hour_of_day SMALLINT CHECK (hour_of_day >= 0 AND hour_of_day <= 23),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Partitioning by date for time-series data
CREATE TABLE content_analytics_y2024m01 PARTITION OF content_analytics
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

-- Indexes
CREATE INDEX idx_analytics_user_date ON content_analytics(user_id, date);
CREATE INDEX idx_analytics_post ON content_analytics(blog_id, post_id);
CREATE INDEX idx_analytics_engagement ON content_analytics(engagement_score DESC);
```

#### 4. audit_logs Table
```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id VARCHAR(255),
    
    -- Request details
    method VARCHAR(10),
    endpoint VARCHAR(500),
    ip_address INET,
    user_agent TEXT,
    
    -- Change tracking
    old_values JSONB,
    new_values JSONB,
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    severity VARCHAR(20) DEFAULT 'info',
    category VARCHAR(50) DEFAULT 'user_action',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Partitioning by month for log retention management
CREATE TABLE audit_logs_y2024m01 PARTITION OF audit_logs
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

-- Indexes
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_created ON audit_logs(created_at);
CREATE INDEX idx_audit_resource ON audit_logs(resource_type, resource_id);
```

## Redis Data Structures

### 1. Session Storage
```redis
# User sessions with expiration
SET session:${sessionToken} ${userDataJSON} EX 604800  # 7 days

# User active sessions list
SADD user:${userId}:sessions ${sessionToken}
```

### 2. Rate Limiting
```redis
# API rate limiting using sliding window
ZADD rate_limit:${userId}:api ${timestamp} ${requestId}
ZREMRANGEBYSCORE rate_limit:${userId}:api 0 ${windowStart}
```

### 3. Caching Layer
```redis
# API response caching
SET cache:api:${endpoint}:${params_hash} ${responseJSON} EX 300

# Database query caching
SET cache:db:${query_hash} ${resultJSON} EX 900

# User preferences caching
HSET user:${userId}:prefs theme dark language en timezone "America/New_York"
```

### 4. Job Queues
```redis
# Background job processing
LPUSH queue:email ${jobDataJSON}
LPUSH queue:analytics ${jobDataJSON}
LPUSH queue:ai_processing ${jobDataJSON}

# Scheduled jobs
ZADD scheduled_jobs ${executeAtTimestamp} ${jobDataJSON}
```

## InfluxDB Schema (Time Series Data)

### Measurements

#### 1. system_metrics
```influxql
# System performance metrics
system_metrics,host=web-01,service=content cpu_usage=75.2,memory_usage=68.5,disk_usage=45.0 1640995200000000000

# Fields:
# - cpu_usage (float): CPU utilization percentage
# - memory_usage (float): Memory utilization percentage  
# - disk_usage (float): Disk utilization percentage
# - network_in (integer): Network bytes in
# - network_out (integer): Network bytes out

# Tags:
# - host: Server hostname
# - service: Microservice name
# - environment: dev/staging/prod
# - region: Cloud region
```

#### 2. api_metrics
```influxql
# API performance metrics
api_metrics,method=GET,endpoint="/api/content",status=200 response_time=145,request_size=1024,response_size=8192 1640995200000000000

# Fields:
# - response_time (integer): Response time in milliseconds
# - request_size (integer): Request size in bytes
# - response_size (integer): Response size in bytes
# - error_count (integer): Number of errors

# Tags:
# - method: HTTP method
# - endpoint: API endpoint
# - status: HTTP status code
# - user_id: User identifier
# - service: Microservice name
```

#### 3. user_engagement
```influxql
# User engagement metrics
user_engagement,user_id=user123,blog_id=blog456 page_views=1,time_spent=300,actions=5 1640995200000000000

# Fields:
# - page_views (integer): Number of page views
# - time_spent (integer): Time spent in seconds
# - actions (integer): Number of user actions
# - bounce_rate (float): Bounce rate percentage

# Tags:
# - user_id: User identifier
# - blog_id: Blog identifier
# - post_id: Post identifier
# - source: Traffic source
```

## Data Migration Strategy

### Phase 1: Current to Enhanced MongoDB
```javascript
// Migration script for existing data
db.posts.aggregate([
  {
    $addFields: {
      analytics: {
        views: { $ifNull: ["$views", 0] },
        shares: { $ifNull: ["$shares", 0] },
        comments: { $ifNull: ["$comments", 0] },
        engagementScore: 0,
        lastAnalyzed: new Date()
      },
      ai: {
        generated: false,
        model: null,
        prompt: null,
        confidence: 0,
        suggestions: []
      },
      versions: [{
        version: 1,
        content: "$content",
        author: "$userId",
        timestamp: "$createdAt",
        changes: "Initial version"
      }]
    }
  },
  {
    $out: "blog_posts"
  }
])
```

### Phase 2: MongoDB to PostgreSQL User Data
```sql
-- ETL process for user data migration
INSERT INTO users (auth_id, email, profile, preferences, created_at)
SELECT 
    mongo_user.auth_id,
    mongo_user.email,
    mongo_user.profile::jsonb,
    mongo_user.preferences::jsonb,
    mongo_user.created_at
FROM mongo_users_staging mongo_user
ON CONFLICT (auth_id) DO UPDATE SET
    profile = EXCLUDED.profile,
    preferences = EXCLUDED.preferences,
    updated_at = NOW();
```

## Backup & Recovery Strategy

### MongoDB Backup
```yaml
Backup Configuration:
  - Full backup: Daily at 2 AM UTC
  - Incremental backup: Every 4 hours
  - Point-in-time recovery: 7-day window
  - Cross-region replication: Automatic
  
Storage:
  - Primary: Cloud provider backup service
  - Secondary: Cross-region object storage
  - Retention: 30 days full, 7 days incremental
```

### PostgreSQL Backup
```yaml
Backup Configuration:
  - Full backup: Daily at 1 AM UTC
  - WAL archiving: Continuous
  - Point-in-time recovery: 14-day window
  - Streaming replication: Real-time to replicas
  
Storage:
  - Primary: Cloud provider backup service
  - Secondary: Cross-region object storage
  - Retention: 90 days full, 14 days WAL
```

### Redis Backup
```yaml
Backup Configuration:
  - RDB snapshots: Every 6 hours
  - AOF: Continuous for durability
  - Cluster backup: Coordinated across nodes
  - Recovery testing: Weekly automated tests
  
Storage:
  - Primary: Memory + disk persistence
  - Secondary: Object storage for snapshots
  - Retention: 7 days snapshots
```

## Performance Optimization

### Query Optimization
```javascript
// MongoDB aggregation pipeline optimization
db.blog_posts.aggregate([
  { $match: { userId: "user123", status: "published" } },
  { $sort: { "analytics.engagementScore": -1 } },
  { $limit: 10 },
  { $project: { 
    title: 1, 
    excerpt: 1, 
    "analytics.views": 1,
    publishedAt: 1 
  }}
])

// Use appropriate indexes
db.blog_posts.createIndex({ 
  "userId": 1, 
  "status": 1, 
  "analytics.engagementScore": -1 
})
```

### Connection Pooling
```yaml
MongoDB Connection Pool:
  - Min connections: 5
  - Max connections: 100
  - Max idle time: 300s
  - Connection timeout: 10s

PostgreSQL Connection Pool (PgBouncer):
  - Pool mode: Transaction
  - Max client connections: 1000
  - Max server connections: 25
  - Pool size: 25

Redis Connection Pool:
  - Max connections: 100
  - Max idle connections: 10
  - Connection timeout: 5s
  - Read timeout: 3s
```

This comprehensive database schema supports the enterprise architecture with proper scaling, performance optimization, and data integrity across all components of the Blogger Manager Webapp.