# API Specifications & Integration Contracts

## Overview

This document defines the comprehensive API specifications for the Blogger Manager Webapp enterprise architecture, including service contracts, integration patterns, and external API specifications.

## API Gateway Configuration

### Gateway Architecture
```yaml
API Gateway: Kong/AWS API Gateway
Base URL: https://api.blogmanager.com
Rate Limiting: 1000 requests/minute per user
Authentication: JWT Bearer tokens
API Versioning: URL path versioning (/v1/, /v2/)

Global Headers:
  - X-Request-ID: Unique request identifier
  - X-User-ID: Authenticated user identifier  
  - X-Client-Version: Client application version
  - Authorization: Bearer {jwt_token}

Rate Limiting Headers:
  - X-RateLimit-Limit: Request limit per window
  - X-RateLimit-Remaining: Requests remaining
  - X-RateLimit-Reset: Window reset timestamp
```

## Service API Specifications

### 1. User Service API

#### Authentication Endpoints

**POST /v1/auth/login**
```yaml
Description: User authentication with OAuth provider
Request:
  body:
    provider: "google" | "microsoft" | "github"
    code: "authorization_code"
    redirect_uri: "string"
    state: "string"

Response:
  200:
    user:
      id: "uuid"
      email: "string"  
      profile:
        name: "string"
        avatar: "string"
        verified: "boolean"
    tokens:
      access_token: "jwt_string"
      refresh_token: "string"
      expires_in: "3600"
    session:
      id: "uuid"
      expires_at: "iso_datetime"

  400:
    error: "invalid_grant"
    message: "Authorization code is invalid or expired"
    
  429:
    error: "rate_limit_exceeded"
    message: "Too many login attempts. Try again in 5 minutes"
```

**POST /v1/auth/refresh**
```yaml
Description: Refresh access token using refresh token
Request:
  body:
    refresh_token: "string"

Response:
  200:
    access_token: "jwt_string"
    expires_in: "3600"
    
  401:
    error: "invalid_token"
    message: "Refresh token is invalid or expired"
```

**POST /v1/auth/logout**
```yaml
Description: Invalidate user session and tokens
Headers:
  Authorization: "Bearer {access_token}"

Response:
  200:
    message: "Successfully logged out"
    
  401:
    error: "unauthorized"
    message: "Invalid or expired token"
```

#### User Profile Endpoints

**GET /v1/users/me**
```yaml
Description: Get current user profile
Headers:
  Authorization: "Bearer {access_token}"

Response:
  200:
    id: "uuid"
    email: "string"
    profile:
      name: "string"
      avatar: "string"
      bio: "string"
      website: "string"
      location: "string"
      timezone: "string"
    preferences:
      theme: "light" | "dark" | "auto"
      language: "en" | "es" | "fr" | "de"
      notifications:
        email: "boolean"
        push: "boolean"
        frequency: "immediate" | "daily" | "weekly"
    subscription:
      plan: "free" | "pro" | "enterprise"
      status: "active" | "cancelled" | "expired"
      features: ["string"]
    usage:
      api_calls_remaining: "number"
      storage_used_bytes: "number"
      bandwidth_used_bytes: "number"
    created_at: "iso_datetime"
```

**PATCH /v1/users/me**
```yaml
Description: Update user profile
Headers:
  Authorization: "Bearer {access_token}"
  Content-Type: "application/json"

Request:
  body:
    profile:
      name: "string"
      bio: "string"
      website: "string"
      location: "string"
      timezone: "string"
    preferences:
      theme: "light" | "dark" | "auto"
      language: "en" | "es" | "fr" | "de"
      notifications:
        email: "boolean"
        push: "boolean"
        frequency: "immediate" | "daily" | "weekly"

Response:
  200:
    # Same as GET /v1/users/me response
    
  400:
    error: "validation_error"
    message: "Invalid request data"
    details:
      - field: "profile.website"
        message: "Must be a valid URL"
```

### 2. Content Service API

#### Blog Management Endpoints

**GET /v1/content/blogs**
```yaml
Description: Get user's blogs from Google Blogger
Headers:
  Authorization: "Bearer {access_token}"

Query Parameters:
  page: "number" (default: 1)
  limit: "number" (default: 10, max: 100)
  status: "all" | "active" | "deleted"

Response:
  200:
    blogs:
      - id: "string"
        name: "string"
        description: "string"
        url: "string"
        status: "LIVE" | "DELETED"
        posts:
          totalItems: "number"
          selfLink: "string"
        pages:
          totalItems: "number"
          selfLink: "string"
        locale:
          language: "string"
          country: "string"
        customMetaData: "string"
        updated: "iso_datetime"
    pagination:
      page: "number"
      limit: "number"
      total: "number"
      pages: "number"
```

**POST /v1/content/blogs/{blogId}/posts**
```yaml
Description: Create a new blog post
Headers:
  Authorization: "Bearer {access_token}"
  Content-Type: "application/json"

Path Parameters:
  blogId: "string" (Google Blog ID)

Request:
  body:
    title: "string" (required)
    content: "string" (required, HTML content)
    labels: ["string"]
    status: "DRAFT" | "LIVE" | "SCHEDULED" (default: "DRAFT")
    schedule:
      publish_date: "iso_datetime" (required if status=SCHEDULED)
      timezone: "string"
    seo:
      meta_description: "string"
      custom_meta_data: "string"
    location:
      name: "string"
      lat: "number"
      lng: "number"
      span: "string"

Response:
  201:
    id: "string"
    title: "string"
    content: "string"
    labels: ["string"]
    status: "DRAFT" | "LIVE" | "SCHEDULED"
    url: "string"
    published: "iso_datetime"
    updated: "iso_datetime"
    author:
      id: "string"
      displayName: "string"
      url: "string"
      image:
        url: "string"
    blog:
      id: "string"
    
  400:
    error: "validation_error"
    message: "Title is required and cannot be empty"
    
  403:
    error: "insufficient_permissions"
    message: "User does not have permission to post to this blog"
```

**GET /v1/content/blogs/{blogId}/posts**
```yaml
Description: Get blog posts with filtering and search
Headers:
  Authorization: "Bearer {access_token}"

Path Parameters:
  blogId: "string"

Query Parameters:
  page: "number" (default: 1)
  limit: "number" (default: 10, max: 100)
  status: "DRAFT" | "LIVE" | "SCHEDULED" | "all"
  labels: "string" (comma-separated)
  search: "string" (search in title and content)
  sort: "published" | "updated" | "title" | "views"
  order: "asc" | "desc" (default: "desc")
  start_date: "iso_date"
  end_date: "iso_date"

Response:
  200:
    posts:
      - id: "string"
        title: "string"
        content: "string"
        labels: ["string"]
        status: "DRAFT" | "LIVE" | "SCHEDULED"
        url: "string"
        published: "iso_datetime"
        updated: "iso_datetime"
        author:
          id: "string"
          displayName: "string"
        analytics:
          views: "number"
          comments: "number" 
          shares: "number"
          engagement_score: "number"
    pagination:
      page: "number"
      limit: "number"
      total: "number"
      pages: "number"
    meta:
      total_drafts: "number"
      total_published: "number"
      total_scheduled: "number"
```

**PUT /v1/content/blogs/{blogId}/posts/{postId}**
```yaml
Description: Update existing blog post
Headers:
  Authorization: "Bearer {access_token}"
  Content-Type: "application/json"

Path Parameters:
  blogId: "string"
  postId: "string"

Request:
  body:
    title: "string"
    content: "string"
    labels: ["string"]
    status: "DRAFT" | "LIVE" | "SCHEDULED"
    schedule:
      publish_date: "iso_datetime"
      timezone: "string"

Response:
  200:
    # Same as POST response
    
  404:
    error: "post_not_found"
    message: "Post not found or user lacks permission"
```

**DELETE /v1/content/blogs/{blogId}/posts/{postId}**
```yaml
Description: Delete blog post
Headers:
  Authorization: "Bearer {access_token}"

Response:
  200:
    message: "Post deleted successfully"
    
  404:
    error: "post_not_found"
    message: "Post not found or already deleted"
```

### 3. AI Service API

#### Content Generation Endpoints

**POST /v1/ai/generate-content**
```yaml
Description: Generate blog content using AI
Headers:
  Authorization: "Bearer {access_token}"
  Content-Type: "application/json"

Request:
  body:
    prompt: "string" (required)
    type: "blog_post" | "outline" | "title" | "meta_description"
    model: "gemini" | "perplexity" (default: "gemini")
    parameters:
      max_tokens: "number" (default: 2000, max: 4000)
      temperature: "number" (0.0 - 1.0, default: 0.7)
      tone: "professional" | "casual" | "creative" | "technical"
      target_audience: "general" | "technical" | "business" | "academic"
    context:
      blog_id: "string"
      previous_posts: ["string"] (post IDs for context)
      seo_keywords: ["string"]
      target_length: "number" (words)

Response:
  200:
    content: "string"
    metadata:
      model_used: "string"
      tokens_consumed: "number"
      processing_time_ms: "number"
      confidence_score: "number" (0.0 - 1.0)
      suggestions:
        - type: "keyword"
          text: "string"
          relevance: "number"
        - type: "improvement"
          text: "string"
          priority: "high" | "medium" | "low"
    usage:
      api_calls_remaining: "number"
      monthly_tokens_used: "number"
      monthly_tokens_limit: "number"
      
  400:
    error: "validation_error"
    message: "Prompt is required and must be at least 10 characters"
    
  429:
    error: "quota_exceeded"
    message: "Monthly AI token limit exceeded. Upgrade plan or wait for reset."
    reset_date: "iso_date"
```

**POST /v1/ai/analyze-content**
```yaml
Description: Analyze content for SEO, readability, and engagement
Headers:
  Authorization: "Bearer {access_token}"
  Content-Type: "application/json"

Request:
  body:
    content: "string" (required)
    title: "string"
    target_keywords: ["string"]
    analysis_types: ["seo", "readability", "sentiment", "engagement"]

Response:
  200:
    analysis:
      seo:
        score: "number" (0-100)
        keyword_density:
          - keyword: "string"
            density: "number"
            optimal_range: "string"
        meta_description_length: "number"
        title_length: "number"
        heading_structure:
          h1_count: "number"
          h2_count: "number"
          h3_count: "number"
        internal_links: "number"
        external_links: "number"
        image_alt_tags: "number"
        recommendations:
          - priority: "high" | "medium" | "low"
            message: "string"
            
      readability:
        flesch_kincaid_grade: "number"
        flesch_reading_ease: "number"
        avg_sentence_length: "number"
        avg_syllables_per_word: "number"
        reading_time_minutes: "number"
        
      sentiment:
        overall: "positive" | "neutral" | "negative"
        score: "number" (-1.0 to 1.0)
        emotions:
          joy: "number"
          sadness: "number"
          anger: "number"
          fear: "number"
          surprise: "number"
          
      engagement:
        predicted_shares: "number"
        predicted_comments: "number"
        viral_potential: "number" (0.0 - 1.0)
        engagement_factors:
          - factor: "string"
            impact: "positive" | "negative"
            strength: "number"
```

### 4. Analytics Service API

#### Engagement Analytics

**GET /v1/analytics/engagement**
```yaml
Description: Get engagement analytics for posts
Headers:
  Authorization: "Bearer {access_token}"

Query Parameters:
  blog_id: "string" (required)
  post_ids: "string" (comma-separated, optional)
  start_date: "iso_date" (required)
  end_date: "iso_date" (required)
  granularity: "hour" | "day" | "week" | "month" (default: "day")
  metrics: "string" (comma-separated: views,shares,comments,likes)

Response:
  200:
    data:
      - date: "iso_date"
        metrics:
          views: "number"
          unique_views: "number"
          shares: "number"
          comments: "number"
          likes: "number"
          engagement_score: "number"
          bounce_rate: "number"
          avg_time_on_page: "number"
    summary:
      total_views: "number"
      total_engagement: "number"
      avg_engagement_rate: "number"
      top_performing_posts:
        - post_id: "string"
          title: "string"
          engagement_score: "number"
          views: "number"
    trends:
      views_change: "number" # percentage change
      engagement_change: "number"
      trend_direction: "up" | "down" | "stable"
```

**GET /v1/analytics/seo**
```yaml
Description: Get SEO performance analytics
Headers:
  Authorization: "Bearer {access_token}"

Query Parameters:
  blog_id: "string" (required)
  post_ids: "string" (comma-separated, optional)
  start_date: "iso_date" (required)
  end_date: "iso_date" (required)

Response:
  200:
    seo_performance:
      search_impressions: "number"
      search_clicks: "number"
      average_ctr: "number"
      average_position: "number"
    keyword_rankings:
      - keyword: "string"
        position: "number"
        impressions: "number"
        clicks: "number"
        ctr: "number"
        url: "string"
    top_pages:
      - url: "string"
        title: "string"
        impressions: "number"
        clicks: "number"
        ctr: "number"
        position: "number"
    recommendations:
      - type: "keyword_opportunity" | "content_gap" | "technical_seo"
        priority: "high" | "medium" | "low"
        message: "string"
        action: "string"
```

### 5. Scheduler Service API

#### Content Scheduling

**POST /v1/scheduler/schedule**
```yaml
Description: Schedule content for future publishing
Headers:
  Authorization: "Bearer {access_token}"
  Content-Type: "application/json"

Request:
  body:
    blog_id: "string" (required)
    post_data:
      title: "string" (required)
      content: "string" (required)
      labels: ["string"]
      seo:
        meta_description: "string"
    schedule:
      publish_date: "iso_datetime" (required)
      timezone: "string" (required)
      auto_publish: "boolean" (default: true)
    notifications:
      email: "boolean" (default: false)
      webhook_url: "string"
    automation:
      social_media_sharing: "boolean" (default: false)
      platforms: ["twitter", "facebook", "linkedin"]

Response:
  201:
    schedule_id: "uuid"
    status: "scheduled"
    publish_date: "iso_datetime"
    created_at: "iso_datetime"
    estimated_publish_time: "iso_datetime"
    
  400:
    error: "invalid_schedule"
    message: "Publish date must be in the future"
```

**GET /v1/scheduler/scheduled**
```yaml
Description: Get scheduled posts
Headers:
  Authorization: "Bearer {access_token}"

Query Parameters:
  blog_id: "string"
  status: "scheduled" | "published" | "failed" | "cancelled"
  start_date: "iso_date"
  end_date: "iso_date"
  page: "number" (default: 1)
  limit: "number" (default: 10, max: 100)

Response:
  200:
    scheduled_posts:
      - schedule_id: "uuid"
        blog_id: "string"
        post_data:
          title: "string"
          content: "string"
          labels: ["string"]
        schedule:
          publish_date: "iso_datetime"
          timezone: "string"
        status: "scheduled" | "published" | "failed" | "cancelled"
        created_at: "iso_datetime"
        published_at: "iso_datetime"
        error_message: "string"
    pagination:
      page: "number"
      limit: "number"
      total: "number"
      pages: "number"
```

## External API Integration Specifications

### Google Blogger API Integration

#### Configuration
```yaml
Base URL: https://www.googleapis.com/blogger/v3
Authentication: OAuth 2.0
Rate Limits:
  - 10,000 requests per day per project
  - 100 requests per 100 seconds per user
Quotas:
  - Blogs: 100 per user
  - Posts: 500 per day per blog
  - Pages: 20 per blog
```

#### Integration Patterns
```yaml
Circuit Breaker Configuration:
  failure_threshold: 5
  timeout: 30s
  reset_timeout: 60s

Retry Logic:
  max_retries: 3
  backoff: exponential
  base_delay: 1s
  max_delay: 30s

Rate Limiting:
  window: 100s
  limit: 100
  strategy: sliding_window

Caching:
  blog_list: 1h
  post_content: 5m
  post_metadata: 15m
```

### AI Services Integration

#### Gemini AI Configuration
```yaml
Base URL: https://generativelanguage.googleapis.com/v1beta
Model: gemini-1.5-pro
Rate Limits:
  - 60 requests per minute
  - 1 million tokens per minute
Max Tokens: 30,000 per request

Request Format:
  POST /models/gemini-1.5-pro:generateContent
  Headers:
    Authorization: Bearer {api_key}
    Content-Type: application/json
  Body:
    contents:
      - parts:
        - text: "string"
    generationConfig:
      temperature: 0.7
      topK: 40
      topP: 0.95
      maxOutputTokens: 2048
```

#### Perplexity AI Configuration
```yaml
Base URL: https://api.perplexity.ai
Model: llama-3.1-sonar-small-128k-online
Rate Limits:
  - 50 requests per minute
  - 200,000 tokens per day
Max Tokens: 16,384 per request

Request Format:
  POST /chat/completions
  Headers:
    Authorization: Bearer {api_key}
    Content-Type: application/json
  Body:
    model: "llama-3.1-sonar-small-128k-online"
    messages:
      - role: "system"
        content: "string"
      - role: "user"
        content: "string"
    temperature: 0.7
    max_tokens: 2048
```

## Error Handling Standards

### HTTP Status Codes
```yaml
Success Codes:
  200: OK - Request successful
  201: Created - Resource created successfully
  204: No Content - Request successful, no content returned

Client Error Codes:
  400: Bad Request - Invalid request data
  401: Unauthorized - Authentication required
  403: Forbidden - Insufficient permissions
  404: Not Found - Resource not found
  409: Conflict - Resource already exists
  422: Unprocessable Entity - Validation errors
  429: Too Many Requests - Rate limit exceeded

Server Error Codes:
  500: Internal Server Error - Server error
  502: Bad Gateway - Upstream service error
  503: Service Unavailable - Service temporarily unavailable
  504: Gateway Timeout - Upstream service timeout
```

### Error Response Format
```json
{
  "error": "error_code",
  "message": "Human readable error message",
  "details": {
    "field": "validation error details",
    "code": "specific_error_code"
  },
  "request_id": "uuid",
  "timestamp": "iso_datetime",
  "documentation": "https://docs.blogmanager.com/errors/error_code"
}
```

## API Security Standards

### Authentication & Authorization
```yaml
Authentication:
  - JWT Bearer tokens required for all authenticated endpoints
  - Token expiration: 15 minutes
  - Refresh token: 7 days
  - Token rotation on refresh

Authorization:
  - Role-based access control (RBAC)
  - Resource-level permissions
  - API key validation for service-to-service calls

Input Validation:
  - JSON schema validation
  - SQL injection prevention
  - XSS protection
  - CSRF tokens for state-changing operations
  - Request size limits: 10MB for content, 1MB for metadata
```

### Request/Response Security Headers
```yaml
Security Headers:
  Request:
    - Authorization: Bearer {jwt_token}
    - X-API-Key: {service_api_key} (for service-to-service)
    - X-Request-ID: {uuid}
    - X-Client-Version: {version}
    
  Response:
    - X-Content-Type-Options: nosniff
    - X-Frame-Options: DENY
    - X-XSS-Protection: 1; mode=block
    - Strict-Transport-Security: max-age=31536000
    - Content-Security-Policy: default-src 'self'
```

This comprehensive API specification provides the foundation for all service interactions and external integrations in the enterprise architecture.