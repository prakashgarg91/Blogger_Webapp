# Blogger Manager Webapp - Multi-Cloud Infrastructure as Code
# Main Terraform configuration for enterprise deployment

terraform {
  required_version = ">= 1.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.0"
    }
    google = {
      source  = "hashicorp/google"
      version = "~> 4.0"
    }
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.0"
    }
    helm = {
      source  = "hashicorp/helm"
      version = "~> 2.0"
    }
  }

  # Remote state configuration
  backend "s3" {
    bucket         = "blogmanager-terraform-state"
    key            = "infrastructure/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "blogmanager-terraform-locks"
  }
}

# Variables
variable "environment" {
  description = "Environment name (dev/staging/prod)"
  type        = string
  default     = "prod"
}

variable "project_name" {
  description = "Project name"
  type        = string
  default     = "blogger-manager"
}

variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "us-east-1"
}

variable "azure_region" {
  description = "Azure region"
  type        = string
  default     = "East US"
}

variable "gcp_region" {
  description = "GCP region"
  type        = string
  default     = "us-central1"
}

variable "domain_name" {
  description = "Domain name for the application"
  type        = string
  default     = "blogmanager.com"
}

# Local values
locals {
  common_tags = {
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "terraform"
    Owner       = "platform-team"
  }
  
  cluster_name = "${var.project_name}-${var.environment}"
}

# AWS Provider Configuration
provider "aws" {
  region = var.aws_region
  
  default_tags {
    tags = local.common_tags
  }
}

# Azure Provider Configuration
provider "azurerm" {
  features {}
}

# Google Cloud Provider Configuration
provider "google" {
  project = var.project_name
  region  = var.gcp_region
}

# Data sources
data "aws_availability_zones" "available" {
  state = "available"
}

data "azurerm_client_config" "current" {}

# AWS Infrastructure Module
module "aws_infrastructure" {
  source = "./modules/aws"
  
  project_name        = var.project_name
  environment        = var.environment
  region             = var.aws_region
  availability_zones = data.aws_availability_zones.available.names
  domain_name        = var.domain_name
  
  # EKS Configuration
  eks_cluster_version = "1.28"
  eks_node_groups = {
    general = {
      instance_types = ["m5.large", "m5.xlarge"]
      scaling_config = {
        desired_size = 3
        max_size     = 10
        min_size     = 1
      }
      capacity_type = "SPOT"
    }
    ai_workloads = {
      instance_types = ["p3.2xlarge"]
      scaling_config = {
        desired_size = 1
        max_size     = 5
        min_size     = 0
      }
      capacity_type = "ON_DEMAND"
      taints = [{
        key    = "workload-type"
        value  = "ai"
        effect = "NO_SCHEDULE"
      }]
    }
  }
  
  # RDS Configuration
  rds_engine_version = "15.4"
  rds_instance_class = "db.t3.medium"
  rds_allocated_storage = 100
  rds_max_allocated_storage = 1000
  
  # ElastiCache Configuration
  redis_node_type = "cache.t3.medium"
  redis_num_cache_nodes = 3
  redis_port = 6379
  
  tags = local.common_tags
}

# Azure Infrastructure Module
module "azure_infrastructure" {
  source = "./modules/azure"
  
  project_name     = var.project_name
  environment     = var.environment
  location        = var.azure_region
  resource_group  = "${var.project_name}-${var.environment}-rg"
  
  # AKS Configuration
  aks_kubernetes_version = "1.28"
  aks_default_node_pool = {
    name                = "default"
    node_count         = 3
    vm_size            = "Standard_D2s_v3"
    availability_zones = ["1", "2", "3"]
    enable_auto_scaling = true
    min_count          = 1
    max_count          = 10
  }
  
  # PostgreSQL Configuration
  postgres_version = "15"
  postgres_sku_name = "GP_Gen5_2"
  postgres_storage_mb = 102400
  
  # Redis Configuration
  redis_capacity = 1
  redis_family   = "C"
  redis_sku_name = "Standard"
  
  tags = local.common_tags
}

# GCP Infrastructure Module
module "gcp_infrastructure" {
  source = "./modules/gcp"
  
  project_id      = var.project_name
  environment     = var.environment
  region          = var.gcp_region
  zones           = ["${var.gcp_region}-a", "${var.gcp_region}-b", "${var.gcp_region}-c"]
  
  # GKE Configuration
  gke_kubernetes_version = "1.28"
  gke_node_pools = {
    default = {
      machine_type   = "e2-medium"
      min_count     = 1
      max_count     = 10
      initial_count = 3
      preemptible   = true
    }
    ai_workloads = {
      machine_type   = "n1-standard-4"
      min_count     = 0
      max_count     = 5
      initial_count = 1
      preemptible   = false
      accelerator = {
        type  = "nvidia-tesla-t4"
        count = 1
      }
      taints = [{
        key    = "workload-type"
        value  = "ai"
        effect = "NO_SCHEDULE"
      }]
    }
  }
  
  # Cloud SQL Configuration
  postgres_version = "POSTGRES_15"
  postgres_tier    = "db-g1-small"
  postgres_disk_size = 100
  
  # Memorystore Configuration
  redis_memory_size_gb = 4
  redis_version       = "REDIS_7_0"
  
  labels = {
    project     = var.project_name
    environment = var.environment
  }
}

# Global Load Balancer and CDN
module "global_lb_cdn" {
  source = "./modules/global-lb"
  
  project_name = var.project_name
  environment  = var.environment
  domain_name  = var.domain_name
  
  # Multi-cloud endpoints
  backend_services = {
    aws = {
      region      = var.aws_region
      load_balancer_dns = module.aws_infrastructure.alb_dns_name
      weight      = 50
      health_check_path = "/health"
    }
    azure = {
      region      = var.azure_region
      load_balancer_ip = module.azure_infrastructure.lb_public_ip
      weight      = 30
      health_check_path = "/health"
    }
    gcp = {
      region      = var.gcp_region
      load_balancer_ip = module.gcp_infrastructure.lb_ip_address
      weight      = 20
      health_check_path = "/health"
    }
  }
  
  # CDN Configuration
  cdn_settings = {
    cache_behavior = {
      default_ttl = 300
      max_ttl     = 31536000
      min_ttl     = 0
    }
    price_class = "PriceClass_All"
    geo_restriction = {
      restriction_type = "none"
    }
  }
  
  # SSL Certificate
  ssl_certificate = {
    domain_name = var.domain_name
    subject_alternative_names = [
      "*.${var.domain_name}",
      "api.${var.domain_name}",
      "www.${var.domain_name}"
    ]
  }
  
  tags = local.common_tags
}

# Monitoring and Observability Stack
module "monitoring" {
  source = "./modules/monitoring"
  
  project_name = var.project_name
  environment  = var.environment
  
  # Prometheus Configuration
  prometheus_config = {
    retention_days = 15
    storage_size   = "100Gi"
    replicas      = 2
  }
  
  # Grafana Configuration
  grafana_config = {
    admin_password = random_password.grafana_admin.result
    replicas      = 2
    persistence_size = "20Gi"
  }
  
  # AlertManager Configuration
  alertmanager_config = {
    replicas = 3
    retention = "120h"
  }
  
  # ELK Stack Configuration
  elasticsearch_config = {
    master_nodes = 3
    data_nodes   = 3
    ingest_nodes = 2
    storage_size = "100Gi"
  }
  
  kibana_config = {
    replicas = 2
  }
  
  logstash_config = {
    replicas = 3
  }
  
  # Jaeger Configuration
  jaeger_config = {
    strategy = "production"
    elasticsearch_enabled = true
  }
  
  tags = local.common_tags
}

# Security Module
module "security" {
  source = "./modules/security"
  
  project_name = var.project_name
  environment  = var.environment
  
  # WAF Configuration
  waf_config = {
    enable_rate_limiting = true
    rate_limit = 1000
    enable_geo_blocking = false
    blocked_countries = []
    enable_ip_whitelist = false
    whitelisted_ips = []
  }
  
  # Secrets Management
  secrets_config = {
    rotation_enabled = true
    rotation_days   = 30
  }
  
  # Network Security
  network_security = {
    enable_ddos_protection = true
    enable_waf = true
    ssl_policy = "TLS_1_2"
  }
  
  tags = local.common_tags
}

# Random password for Grafana admin
resource "random_password" "grafana_admin" {
  length  = 16
  special = true
}

# Outputs
output "aws_cluster_endpoint" {
  description = "AWS EKS cluster endpoint"
  value       = module.aws_infrastructure.eks_cluster_endpoint
}

output "azure_cluster_endpoint" {
  description = "Azure AKS cluster endpoint"
  value       = module.azure_infrastructure.aks_cluster_endpoint
}

output "gcp_cluster_endpoint" {
  description = "GCP GKE cluster endpoint"
  value       = module.gcp_infrastructure.gke_cluster_endpoint
}

output "global_load_balancer_dns" {
  description = "Global load balancer DNS name"
  value       = module.global_lb_cdn.cloudfront_domain_name
}

output "application_url" {
  description = "Application URL"
  value       = "https://${var.domain_name}"
}

output "api_url" {
  description = "API URL"
  value       = "https://api.${var.domain_name}"
}

output "monitoring_dashboard" {
  description = "Grafana dashboard URL"
  value       = "https://grafana.${var.domain_name}"
}

output "database_endpoints" {
  description = "Database endpoints"
  value = {
    aws_rds_postgres   = module.aws_infrastructure.rds_endpoint
    aws_elasticache   = module.aws_infrastructure.redis_endpoint
    azure_postgres    = module.azure_infrastructure.postgres_fqdn
    azure_redis       = module.azure_infrastructure.redis_hostname
    gcp_postgres      = module.gcp_infrastructure.postgres_connection_name
    gcp_redis         = module.gcp_infrastructure.redis_host
  }
  sensitive = true
}

output "grafana_admin_password" {
  description = "Grafana admin password"
  value       = random_password.grafana_admin.result
  sensitive   = true
}