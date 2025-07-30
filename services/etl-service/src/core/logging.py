"""
Structured Logging Configuration

This module sets up structured logging using structlog for consistent,
machine-readable logs across the ETL service with proper correlation IDs.
"""

import logging
import sys
from typing import Any, Dict

import structlog
from pythonjsonlogger import jsonlogger

from src.core.config import get_settings


def setup_logging() -> None:
    """
    Configure structured logging for the application.
    
    Sets up structlog with JSON formatting for production and
    human-readable formatting for development environments.
    """
    settings = get_settings()
    
    # Configure standard library logging
    logging.basicConfig(
        format="%(message)s",
        stream=sys.stdout,
        level=getattr(logging, settings.log_level),
    )
    
    # Configure structlog processors
    processors = [
        # Add correlation ID to all log entries
        add_correlation_id,
        # Add service information
        add_service_info,
        # Add timestamp
        structlog.stdlib.add_log_level,
        structlog.stdlib.add_logger_name,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
    ]
    
    if settings.is_development:
        # Human-readable output for development
        processors.extend([
            structlog.dev.ConsoleRenderer(colors=True)
        ])
    else:
        # JSON output for production
        processors.extend([
            structlog.processors.JSONRenderer()
        ])
    
    # Configure structlog
    structlog.configure(
        processors=processors,
        wrapper_class=structlog.stdlib.BoundLogger,
        logger_factory=structlog.stdlib.LoggerFactory(),
        context_class=dict,
        cache_logger_on_first_use=True,
    )
    
    # Configure specific loggers
    configure_third_party_loggers(settings)


def configure_third_party_loggers(settings) -> None:
    """
    Configure logging levels for third-party libraries.
    
    Args:
        settings: Application settings
    """
    # Reduce noise from third-party libraries
    logging.getLogger("uvicorn").setLevel(logging.WARNING)
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("fastapi").setLevel(logging.WARNING)
    
    if not settings.debug:
        logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)
        logging.getLogger("sqlalchemy.pool").setLevel(logging.WARNING)
        logging.getLogger("aioredis").setLevel(logging.WARNING)
        logging.getLogger("aiokafka").setLevel(logging.WARNING)


def add_correlation_id(logger, method_name: str, event_dict: Dict[str, Any]) -> Dict[str, Any]:
    """
    Add correlation ID to log entries.
    
    This processor adds the correlation ID from the current context
    to all log entries for request tracing.
    
    Args:
        logger: The logger instance
        method_name: The logging method name
        event_dict: The event dictionary
        
    Returns:
        Dict: Updated event dictionary with correlation ID
    """
    from contextvars import ContextVar
    
    # Try to get correlation ID from context
    correlation_id_var: ContextVar[str] = ContextVar('correlation_id', default=None)
    correlation_id = correlation_id_var.get()
    
    if correlation_id:
        event_dict["correlation_id"] = correlation_id
    
    return event_dict


def add_service_info(logger, method_name: str, event_dict: Dict[str, Any]) -> Dict[str, Any]:
    """
    Add service information to log entries.
    
    This processor adds consistent service metadata to all log entries
    for better log aggregation and filtering.
    
    Args:
        logger: The logger instance
        method_name: The logging method name
        event_dict: The event dictionary
        
    Returns:
        Dict: Updated event dictionary with service info
    """
    settings = get_settings()
    
    event_dict.update({
        "service": "etl-service",
        "version": "1.0.0",
        "environment": settings.environment,
    })
    
    return event_dict


class CorrelationFilter(logging.Filter):
    """
    Logging filter to add correlation ID to log records.
    
    This filter adds the correlation ID from the current context
    to all log records for request tracing across services.
    """
    
    def filter(self, record: logging.LogRecord) -> bool:
        """
        Add correlation ID to the log record.
        
        Args:
            record: The log record to filter
            
        Returns:
            bool: Always True to allow the record
        """
        from contextvars import ContextVar
        
        correlation_id_var: ContextVar[str] = ContextVar('correlation_id', default=None)
        correlation_id = correlation_id_var.get()
        
        if correlation_id:
            record.correlation_id = correlation_id
        else:
            record.correlation_id = "unknown"
        
        return True


class JSONFormatter(jsonlogger.JsonFormatter):
    """
    Custom JSON formatter for structured logging.
    
    Extends the standard JSON formatter to include additional
    fields and proper formatting for our logging requirements.
    """
    
    def add_fields(self, log_record: Dict[str, Any], record: logging.LogRecord, message_dict: Dict[str, Any]) -> None:
        """
        Add custom fields to the log record.
        
        Args:
            log_record: The log record dictionary
            record: The original log record
            message_dict: The message dictionary
        """
        super().add_fields(log_record, record, message_dict)
        
        # Add service information
        settings = get_settings()
        log_record.update({
            "service": "etl-service",
            "version": "1.0.0",
            "environment": settings.environment,
        })
        
        # Add correlation ID if available
        if hasattr(record, 'correlation_id'):
            log_record["correlation_id"] = record.correlation_id


def get_logger(name: str) -> structlog.BoundLogger:
    """
    Get a configured logger instance.
    
    Args:
        name: Logger name (usually __name__)
        
    Returns:
        structlog.BoundLogger: Configured logger instance
        
    Example:
        logger = get_logger(__name__)
        logger.info("Processing file", file_name="data.xlsx", user_id="123")
    """
    return structlog.get_logger(name)


def log_function_call(func_name: str, **kwargs) -> None:
    """
    Log function call with parameters.
    
    Args:
        func_name: Name of the function being called
        **kwargs: Function parameters to log
        
    Example:
        log_function_call("process_file", file_name="data.xlsx", user_id="123")
    """
    logger = get_logger("function_calls")
    logger.info(f"Calling {func_name}", **kwargs)


def log_performance(operation: str, duration: float, **kwargs) -> None:
    """
    Log performance metrics for operations.
    
    Args:
        operation: Name of the operation
        duration: Duration in seconds
        **kwargs: Additional context
        
    Example:
        log_performance("file_upload", 2.5, file_size=1024000, user_id="123")
    """
    logger = get_logger("performance")
    logger.info(
        f"Performance metric: {operation}",
        operation=operation,
        duration_seconds=duration,
        **kwargs
    )


def log_error(error: Exception, context: Dict[str, Any] = None) -> None:
    """
    Log error with context information.
    
    Args:
        error: The exception that occurred
        context: Additional context information
        
    Example:
        try:
            process_file(file)
        except Exception as e:
            log_error(e, {"file_name": "data.xlsx", "user_id": "123"})
    """
    logger = get_logger("errors")
    logger.error(
        "Error occurred",
        error_type=error.__class__.__name__,
        error_message=str(error),
        **(context or {})
    )