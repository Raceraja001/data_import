"""
Prometheus Metrics Configuration

This module sets up Prometheus metrics collection for monitoring
the ETL service performance, errors, and business metrics.
"""

from typing import Dict, Optional

from prometheus_client import Counter, Histogram, Gauge, Info
import structlog

from src.core.config import get_settings


logger = structlog.get_logger(__name__)

# Application info metric
app_info = Info('etl_service_info', 'ETL Service Information')

# HTTP request metrics
http_requests_total = Counter(
    'etl_service_http_requests_total',
    'Total HTTP requests',
    ['method', 'endpoint', 'status_code']
)

http_request_duration_seconds = Histogram(
    'etl_service_http_request_duration_seconds',
    'HTTP request duration in seconds',
    ['method', 'endpoint'],
    buckets=[0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0]
)

# Database metrics
database_connections_active = Gauge(
    'etl_service_database_connections_active',
    'Number of active database connections'
)

database_query_duration_seconds = Histogram(
    'etl_service_database_query_duration_seconds',
    'Database query duration in seconds',
    ['operation'],
    buckets=[0.01, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0]
)

database_errors_total = Counter(
    'etl_service_database_errors_total',
    'Total database errors',
    ['error_type']
)

# File processing metrics
files_uploaded_total = Counter(
    'etl_service_files_uploaded_total',
    'Total files uploaded',
    ['file_type', 'status']
)

file_upload_duration_seconds = Histogram(
    'etl_service_file_upload_duration_seconds',
    'File upload duration in seconds',
    ['file_type'],
    buckets=[1.0, 5.0, 10.0, 30.0, 60.0, 120.0, 300.0]
)

file_size_bytes = Histogram(
    'etl_service_file_size_bytes',
    'File size in bytes',
    ['file_type'],
    buckets=[1024, 10240, 102400, 1048576, 10485760, 104857600]  # 1KB to 100MB
)

# Import processing metrics
imports_started_total = Counter(
    'etl_service_imports_started_total',
    'Total import operations started'
)

imports_completed_total = Counter(
    'etl_service_imports_completed_total',
    'Total import operations completed',
    ['status']
)

import_duration_seconds = Histogram(
    'etl_service_import_duration_seconds',
    'Import operation duration in seconds',
    buckets=[10.0, 30.0, 60.0, 300.0, 600.0, 1800.0, 3600.0]  # 10s to 1h
)

import_rows_processed_total = Counter(
    'etl_service_import_rows_processed_total',
    'Total rows processed during imports',
    ['status']
)

import_errors_total = Counter(
    'etl_service_import_errors_total',
    'Total import errors',
    ['error_type']
)

# Active operations metrics
active_imports = Gauge(
    'etl_service_active_imports',
    'Number of currently active import operations'
)

active_uploads = Gauge(
    'etl_service_active_uploads',
    'Number of currently active file uploads'
)

# Redis metrics
redis_operations_total = Counter(
    'etl_service_redis_operations_total',
    'Total Redis operations',
    ['operation', 'status']
)

redis_operation_duration_seconds = Histogram(
    'etl_service_redis_operation_duration_seconds',
    'Redis operation duration in seconds',
    ['operation'],
    buckets=[0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5]
)

# Kafka metrics
kafka_messages_produced_total = Counter(
    'etl_service_kafka_messages_produced_total',
    'Total Kafka messages produced',
    ['topic', 'status']
)

kafka_messages_consumed_total = Counter(
    'etl_service_kafka_messages_consumed_total',
    'Total Kafka messages consumed',
    ['topic', 'status']
)

# Business metrics
sessions_created_total = Counter(
    'etl_service_sessions_created_total',
    'Total import sessions created'
)

column_mappings_created_total = Counter(
    'etl_service_column_mappings_created_total',
    'Total column mappings created'
)

data_validation_errors_total = Counter(
    'etl_service_data_validation_errors_total',
    'Total data validation errors',
    ['validation_type']
)


def setup_metrics() -> None:
    """
    Initialize metrics with application information.
    
    Sets up the application info metric with version and environment
    information for monitoring dashboards.
    """
    settings = get_settings()
    
    app_info.info({
        'version': '1.0.0',
        'environment': settings.environment,
        'service': 'etl-service'
    })
    
    logger.info("Prometheus metrics initialized")


class MetricsCollector:
    """
    Utility class for collecting and recording metrics.
    
    Provides convenient methods for recording various types of metrics
    with proper error handling and logging.
    """
    
    @staticmethod
    def record_http_request(method: str, endpoint: str, status_code: int, duration: float) -> None:
        """
        Record HTTP request metrics.
        
        Args:
            method: HTTP method (GET, POST, etc.)
            endpoint: API endpoint path
            status_code: HTTP status code
            duration: Request duration in seconds
        """
        http_requests_total.labels(
            method=method,
            endpoint=endpoint,
            status_code=str(status_code)
        ).inc()
        
        http_request_duration_seconds.labels(
            method=method,
            endpoint=endpoint
        ).observe(duration)
    
    @staticmethod
    def record_database_query(operation: str, duration: float, success: bool = True) -> None:
        """
        Record database query metrics.
        
        Args:
            operation: Database operation type
            duration: Query duration in seconds
            success: Whether the query was successful
        """
        database_query_duration_seconds.labels(operation=operation).observe(duration)
        
        if not success:
            database_errors_total.labels(error_type="query_error").inc()
    
    @staticmethod
    def record_file_upload(file_type: str, file_size: int, duration: float, success: bool = True) -> None:
        """
        Record file upload metrics.
        
        Args:
            file_type: Type of file uploaded (xlsx, csv, etc.)
            file_size: Size of file in bytes
            duration: Upload duration in seconds
            success: Whether the upload was successful
        """
        status = "success" if success else "error"
        
        files_uploaded_total.labels(file_type=file_type, status=status).inc()
        file_upload_duration_seconds.labels(file_type=file_type).observe(duration)
        file_size_bytes.labels(file_type=file_type).observe(file_size)
    
    @staticmethod
    def record_import_start() -> None:
        """Record the start of an import operation."""
        imports_started_total.inc()
        active_imports.inc()
    
    @staticmethod
    def record_import_completion(status: str, duration: float, rows_processed: int) -> None:
        """
        Record import completion metrics.
        
        Args:
            status: Import status (success, error, cancelled)
            duration: Import duration in seconds
            rows_processed: Number of rows processed
        """
        imports_completed_total.labels(status=status).inc()
        import_duration_seconds.observe(duration)
        import_rows_processed_total.labels(status=status).inc(rows_processed)
        active_imports.dec()
    
    @staticmethod
    def record_import_error(error_type: str) -> None:
        """
        Record import error metrics.
        
        Args:
            error_type: Type of error that occurred
        """
        import_errors_total.labels(error_type=error_type).inc()
    
    @staticmethod
    def record_validation_error(validation_type: str) -> None:
        """
        Record data validation error metrics.
        
        Args:
            validation_type: Type of validation that failed
        """
        data_validation_errors_total.labels(validation_type=validation_type).inc()
    
    @staticmethod
    def record_redis_operation(operation: str, duration: float, success: bool = True) -> None:
        """
        Record Redis operation metrics.
        
        Args:
            operation: Redis operation type
            duration: Operation duration in seconds
            success: Whether the operation was successful
        """
        status = "success" if success else "error"
        
        redis_operations_total.labels(operation=operation, status=status).inc()
        redis_operation_duration_seconds.labels(operation=operation).observe(duration)
    
    @staticmethod
    def record_kafka_message(topic: str, produced: bool = True, success: bool = True) -> None:
        """
        Record Kafka message metrics.
        
        Args:
            topic: Kafka topic name
            produced: Whether message was produced (True) or consumed (False)
            success: Whether the operation was successful
        """
        status = "success" if success else "error"
        
        if produced:
            kafka_messages_produced_total.labels(topic=topic, status=status).inc()
        else:
            kafka_messages_consumed_total.labels(topic=topic, status=status).inc()
    
    @staticmethod
    def record_session_created() -> None:
        """Record the creation of a new import session."""
        sessions_created_total.inc()
    
    @staticmethod
    def record_column_mapping_created() -> None:
        """Record the creation of a new column mapping."""
        column_mappings_created_total.inc()
    
    @staticmethod
    def update_active_connections(count: int) -> None:
        """
        Update the active database connections gauge.
        
        Args:
            count: Current number of active connections
        """
        database_connections_active.set(count)
    
    @staticmethod
    def increment_active_uploads() -> None:
        """Increment the active uploads counter."""
        active_uploads.inc()
    
    @staticmethod
    def decrement_active_uploads() -> None:
        """Decrement the active uploads counter."""
        active_uploads.dec()


# Global metrics collector instance
metrics = MetricsCollector()