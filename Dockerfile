# Multi-stage build for production optimization
# Build stage
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Install system dependencies for native modules
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    git

# Copy package files
COPY package*.json ./
COPY backend/package*.json ./backend/

# Install frontend dependencies
RUN npm ci --only=production --ignore-scripts

# Install backend dependencies
WORKDIR /app/backend
RUN npm ci --only=production --ignore-scripts

# Switch back to app directory
WORKDIR /app

# Copy source code
COPY . .

# Build the frontend application
RUN npm run build

# Production stage
FROM node:20-alpine AS production

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S blogger -u 1001 -G nodejs

# Install security updates and required packages
RUN apk update && \
    apk upgrade && \
    apk add --no-cache \
        dumb-init \
        curl \
        tini && \
    rm -rf /var/cache/apk/*

# Set working directory
WORKDIR /app

# Copy built application from builder stage
COPY --from=builder --chown=blogger:nodejs /app/dist ./dist
COPY --from=builder --chown=blogger:nodejs /app/backend ./backend
COPY --from=builder --chown=blogger:nodejs /app/package*.json ./

# Copy health check script
COPY --chown=blogger:nodejs health-check.js ./

# Create necessary directories
RUN mkdir -p /app/logs /app/tmp && \
    chown -R blogger:nodejs /app

# Switch to non-root user
USER blogger

# Set environment variables
ENV NODE_ENV=production \
    PORT=3000 \
    FRONTEND_PORT=5173 \
    LOG_LEVEL=info \
    DISABLE_OPENCOLLECTIVE=1 \
    SUPPRESS_NO_CONFIG_WARNING=1

# Expose ports
EXPOSE 3000 5173

# Health check
HEALTHCHEK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD node health-check.js || exit 1

# Use tini as init system to handle signals properly
ENTRYPOINT ["tini", "--"]

# Start application with proper signal handling
CMD ["sh", "-c", "cd backend && node index.js & cd /app && npx vite preview --host --port 5173 & wait"]

# Add labels for better image management
LABEL maintainer="Blogger Webapp Team" \
      version="1.0.0" \
      description="Production-ready Blogger Webapp with security hardening" \
      org.opencontainers.image.title="Blogger Webapp" \
      org.opencontainers.image.description="Full-stack blogging application" \
      org.opencontainers.image.version="1.0.0" \
      org.opencontainers.image.created="$(date -u +'%Y-%m-%dT%H:%M:%SZ')" \
      org.opencontainers.image.source="https://github.com/prakashgarg91/Blogger_Webapp" \
      org.opencontainers.image.licenses="MIT"
