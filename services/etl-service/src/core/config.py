"""
Configuration Management

This module handles all configuration settings for the ETL service,
including database connections, Redis, Kafka, and other service settings.
"""

import os
from functools import lru_cache
from typing import List, Optional

from pydantic import Field, validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """
    Application settings with environment variable support.
    
    All settings can be overridden using environment variables.
    For example, DATABASE_URL can be set via the DATABASE_URL env var.
    """
    
    # Application settings
    app_name: str = Field(default="ETL Service", description="Application name")
    environment: str = Field(default="development", description="Environment (development, staging, production)")
    debug: bool = Field(default=True, description="Enable debug mode")
    log_level: str = Field(default="INFO", description="Logging level")
    
    # Server settings
    host: str = Field(default="0.0.0.0", description="Server host")
    port: int = Field(default=8001, description="Server port")
    workers: int = Field(default=1, description="Number of worker processes")
    
    # Security settings
    secret_key: str = Field(default="your-secret-key-change-in-production", description="Secret key for JWT")
    algorithm: str = Field(default="HS256", description="JWT algorithm")
    access_token_expire_minutes: int = Field(default=30, description="Access token expiration in minutes")
    
    # CORS settings
    allowed_origins: List[str] = Field(
        default=["http://localhost:3000", "http://localhost:3001"],
        description="Allowed CORS origins"
    )
    allowed_hosts: List[str] = Field(
        default=["localhost", "127.0.0.1", "0.0.0.0"],
        description="Allowed hosts"
    )
    
    # Database settings
    database_url: str = Field(
        default="postgresql+asyncpg://drs_user:drs_password@localhost:5432/dynamic_reporting_system",
        description="Database connection URL"
    )
    database_pool_size: int = Field(default=10, description="Database connection pool size")
    database_max_overflow: int = Field(default=20, description="Database max overflow connections")
    database_pool_timeout: int = Field(default=30, description="Database pool timeout in seconds")
    
    # Redis settings
    redis_url: str = Field(default="redis://localhost:6379/0", description="Redis connection URL")
    redis_max_connections: int = Field(default=10, description="Redis max connections")
    redis_socket_timeout: int = Field(default=5, description="Redis socket timeout in seconds")
    
    # Kafka settings
    kafka_bootstrap_servers: List[str] = Field(
        default=["localhost:9092"],
        description="Kafka bootstrap servers"
    )
    kafka_group_id: str = Field(default="etl-service", description="Kafka consumer group ID")
    kafka_auto_offset_reset: str = Field(default="earliest", description="Kafka auto offset reset")
    
    # File storage settings
    file_storage_provider: str = Field(default="minio", description="File storage provider (minio, s3, local)")
    file_storage_bucket: str = Field(default="etl-files", description="File storage bucket name")
    file_max_size_mb: int = Field(default=100, description="Maximum file size in MB")
    file_allowed_extensions: List[str] = Field(
        default=[".xlsx", ".xls", ".csv"],
        description="Allowed file extensions"
    )
    
    # MinIO settings (for local development)
    minio_endpoint: str = Field(default="localhost:9000", description="MinIO endpoint")
    minio_access_key: str = Field(default="drs_user", description="MinIO access key")
    minio_secret_key: str = Field(default="drs_password", description="MinIO secret key")
    minio_secure: bool = Field(default=False, description="Use HTTPS for MinIO")
    
    # Processing settings
    batch_size: int = Field(default=1000, description="Default batch size for data processing")
    max_concurrent_imports: int = Field(default=5, description="Maximum concurrent import operations")
    import_timeout_minutes: int = Field(default=60, description="Import timeout in minutes")
    
    # Monitoring settings
    enable_metrics: bool = Field(default=True, description="Enable Prometheus metrics")
    metrics_port: int = Field(default=8001, description="Metrics endpoint port")
    
    # External service URLs
    user_service_url: str = Field(default="http://user-service:8002", description="User service URL")
    notification_service_url: str = Field(default="http://notification-service:8003", description="Notification service URL")
    
    @validator("environment")
    def validate_environment(cls, v):
        """Validate environment setting."""
        allowed_environments = ["development", "staging", "production"]
        if v not in allowed_environments:
            raise ValueError(f"Environment must be one of: {allowed_environments}")
        return v
    
    @validator("log_level")
    def validate_log_level(cls, v):
        """Validate log level setting."""
        allowed_levels = ["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]
        if v.upper() not in allowed_levels:
            raise ValueError(f"Log level must be one of: {allowed_levels}")
        return v.upper()
    
    @validator("file_storage_provider")
    def validate_file_storage_provider(cls, v):
        """Validate file storage provider."""
        allowed_providers = ["minio", "s3", "gcs", "azure", "local"]
        if v not in allowed_providers:
            raise ValueError(f"File storage provider must be one of: {allowed_providers}")
        return v
    
    @property
    def is_development(self) -> bool:
        """Check if running in development environment."""
        return self.environment == "development"
    
    @property
    def is_production(self) -> bool:
        """Check if running in production environment."""
        return self.environment == "production"
    
    @property
    def database_url_sync(self) -> str:
        """Get synchronous database URL (for Alembic migrations)."""
        return self.database_url.replace("+asyncpg", "")
    
    class Config:
        """Pydantic configuration."""
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    """
    Get cached application settings.
    
    This function uses LRU cache to ensure settings are loaded only once
    and reused throughout the application lifecycle.
    
    Returns:
        Settings: Application configuration settings
    """
    return Settings()


# Export commonly used settings
settings = get_settings()