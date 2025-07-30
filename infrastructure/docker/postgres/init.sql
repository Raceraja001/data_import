-- Initialize Dynamic Reporting System Database
-- This script sets up the initial database structure for all services

-- Create databases for different services
CREATE DATABASE etl_service;
CREATE DATABASE user_service;
CREATE DATABASE report_service;
CREATE DATABASE project_service;
CREATE DATABASE crm_service;

-- Create users for different services
CREATE USER etl_user WITH PASSWORD 'etl_password';
CREATE USER user_service_user WITH PASSWORD 'user_service_password';
CREATE USER report_service_user WITH PASSWORD 'report_service_password';
CREATE USER project_service_user WITH PASSWORD 'project_service_password';
CREATE USER crm_service_user WITH PASSWORD 'crm_service_password';

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE etl_service TO etl_user;
GRANT ALL PRIVILEGES ON DATABASE user_service TO user_service_user;
GRANT ALL PRIVILEGES ON DATABASE report_service TO report_service_user;
GRANT ALL PRIVILEGES ON DATABASE project_service TO project_service_user;
GRANT ALL PRIVILEGES ON DATABASE crm_service TO crm_service_user;

-- Connect to main database and create shared schemas
\c dynamic_reporting_system;

-- Create shared schemas
CREATE SCHEMA IF NOT EXISTS shared;
CREATE SCHEMA IF NOT EXISTS audit;
CREATE SCHEMA IF NOT EXISTS events;

-- Create shared tables that all services might need

-- Organizations table (multi-tenancy support)
CREATE TABLE shared.organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    domain VARCHAR(255),
    logo_url VARCHAR(500),
    settings JSONB DEFAULT '{}',
    subscription_plan VARCHAR(50) DEFAULT 'free',
    subscription_status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_subscription_plan CHECK (subscription_plan IN ('free', 'basic', 'professional', 'enterprise')),
    CONSTRAINT valid_subscription_status CHECK (subscription_status IN ('active', 'cancelled', 'expired', 'suspended'))
);

-- Users table (shared across all services)
CREATE TABLE shared.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    avatar_url VARCHAR(500),
    timezone VARCHAR(50) DEFAULT 'UTC',
    language VARCHAR(10) DEFAULT 'en',
    status VARCHAR(20) DEFAULT 'active',
    email_verified BOOLEAN DEFAULT FALSE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_status CHECK (status IN ('active', 'inactive', 'suspended', 'deleted'))
);

-- User organization memberships
CREATE TABLE shared.user_organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES shared.users(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES shared.organizations(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL DEFAULT 'member',
    permissions JSONB DEFAULT '[]',
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(user_id, organization_id),
    CONSTRAINT valid_role CHECK (role IN ('owner', 'admin', 'manager', 'member', 'viewer'))
);

-- Event store for all services
CREATE TABLE events.event_store (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_id UUID NOT NULL,
    aggregate_type VARCHAR(100) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    event_version INTEGER NOT NULL DEFAULT 1,
    event_data JSONB NOT NULL,
    metadata JSONB DEFAULT '{}',
    user_id UUID REFERENCES shared.users(id),
    organization_id UUID REFERENCES shared.organizations(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(aggregate_id, event_version)
);

-- Shared file storage across all services
CREATE TABLE shared.files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_name VARCHAR(255) NOT NULL,
    stored_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    storage_provider VARCHAR(50) DEFAULT 'minio',
    checksum VARCHAR(64),
    metadata JSONB DEFAULT '{}',
    uploaded_by UUID NOT NULL REFERENCES shared.users(id),
    organization_id UUID NOT NULL REFERENCES shared.organizations(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_storage_provider CHECK (storage_provider IN ('minio', 's3', 'gcs', 'azure'))
);

-- Audit logs for all services
CREATE TABLE audit.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES shared.users(id),
    organization_id UUID REFERENCES shared.organizations(id),
    service_name VARCHAR(100) NOT NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id UUID,
    status VARCHAR(50) NOT NULL,
    details JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_status CHECK (status IN ('success', 'failure', 'warning'))
);

-- Create indexes for better performance
CREATE INDEX idx_users_email ON shared.users(email);
CREATE INDEX idx_users_status ON shared.users(status);
CREATE INDEX idx_users_created_at ON shared.users(created_at);

CREATE INDEX idx_user_organizations_user_id ON shared.user_organizations(user_id);
CREATE INDEX idx_user_organizations_organization_id ON shared.user_organizations(organization_id);

CREATE INDEX idx_event_store_aggregate ON events.event_store(aggregate_id, aggregate_type);
CREATE INDEX idx_event_store_type ON events.event_store(event_type);
CREATE INDEX idx_event_store_created_at ON events.event_store(created_at);

CREATE INDEX idx_files_uploaded_by ON shared.files(uploaded_by);
CREATE INDEX idx_files_organization ON shared.files(organization_id);
CREATE INDEX idx_files_created_at ON shared.files(created_at);

CREATE INDEX idx_audit_logs_user_id ON audit.audit_logs(user_id);
CREATE INDEX idx_audit_logs_service ON audit.audit_logs(service_name);
CREATE INDEX idx_audit_logs_action ON audit.audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON audit.audit_logs(created_at);

-- Insert default organization and admin user
INSERT INTO shared.organizations (name, slug, domain) 
VALUES ('Default Organization', 'default', 'localhost');

INSERT INTO shared.users (email, password_hash, first_name, last_name, status, email_verified)
VALUES ('admin@localhost', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VJWZp/k/K', 'Admin', 'User', 'active', true);

-- Link admin user to default organization
INSERT INTO shared.user_organizations (user_id, organization_id, role)
SELECT u.id, o.id, 'owner'
FROM shared.users u, shared.organizations o
WHERE u.email = 'admin@localhost' AND o.slug = 'default';