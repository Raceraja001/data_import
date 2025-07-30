"""
Custom Exception Classes

This module defines custom exceptions for the ETL service
with proper error codes, messages, and structured error handling.
"""

from datetime import datetime
from typing import Any, Dict, Optional


class ETLException(Exception):
    """
    Base exception class for all ETL service errors.
    
    Provides structured error information including error codes,
    user-friendly messages, and additional context details.
    """
    
    def __init__(
        self,
        message: str,
        error_type: str = "etl_error",
        status_code: int = 500,
        details: Optional[Dict[str, Any]] = None,
    ):
        """
        Initialize ETL exception.
        
        Args:
            message: Human-readable error message
            error_type: Machine-readable error type identifier
            status_code: HTTP status code for API responses
            details: Additional error context and details
        """
        super().__init__(message)
        self.message = message
        self.error_type = error_type
        self.status_code = status_code
        self.details = details or {}
        self.timestamp = datetime.utcnow()


class ValidationError(ETLException):
    """Exception raised for data validation errors."""
    
    def __init__(self, message: str, field: Optional[str] = None, value: Any = None):
        super().__init__(
            message=message,
            error_type="validation_error",
            status_code=400,
            details={
                "field": field,
                "value": str(value) if value is not None else None,
            }
        )


class FileProcessingError(ETLException):
    """Exception raised for file processing errors."""
    
    def __init__(self, message: str, file_name: Optional[str] = None, file_type: Optional[str] = None):
        super().__init__(
            message=message,
            error_type="file_processing_error",
            status_code=422,
            details={
                "file_name": file_name,
                "file_type": file_type,
            }
        )


class DatabaseError(ETLException):
    """Exception raised for database operation errors."""
    
    def __init__(self, message: str, operation: Optional[str] = None, table: Optional[str] = None):
        super().__init__(
            message=message,
            error_type="database_error",
            status_code=500,
            details={
                "operation": operation,
                "table": table,
            }
        )


class ImportError(ETLException):
    """Exception raised for data import errors."""
    
    def __init__(
        self,
        message: str,
        session_id: Optional[str] = None,
        row_number: Optional[int] = None,
        column: Optional[str] = None,
    ):
        super().__init__(
            message=message,
            error_type="import_error",
            status_code=422,
            details={
                "session_id": session_id,
                "row_number": row_number,
                "column": column,
            }
        )


class AuthenticationError(ETLException):
    """Exception raised for authentication errors."""
    
    def __init__(self, message: str = "Authentication required"):
        super().__init__(
            message=message,
            error_type="authentication_error",
            status_code=401,
        )


class AuthorizationError(ETLException):
    """Exception raised for authorization errors."""
    
    def __init__(self, message: str = "Insufficient permissions", resource: Optional[str] = None):
        super().__init__(
            message=message,
            error_type="authorization_error",
            status_code=403,
            details={"resource": resource}
        )


class ResourceNotFoundError(ETLException):
    """Exception raised when a requested resource is not found."""
    
    def __init__(self, message: str, resource_type: Optional[str] = None, resource_id: Optional[str] = None):
        super().__init__(
            message=message,
            error_type="resource_not_found",
            status_code=404,
            details={
                "resource_type": resource_type,
                "resource_id": resource_id,
            }
        )


class ConfigurationError(ETLException):
    """Exception raised for configuration errors."""
    
    def __init__(self, message: str, setting: Optional[str] = None):
        super().__init__(
            message=message,
            error_type="configuration_error",
            status_code=500,
            details={"setting": setting}
        )


class ExternalServiceError(ETLException):
    """Exception raised for external service communication errors."""
    
    def __init__(self, message: str, service: Optional[str] = None, status_code: int = 502):
        super().__init__(
            message=message,
            error_type="external_service_error",
            status_code=status_code,
            details={"service": service}
        )


class RateLimitError(ETLException):
    """Exception raised when rate limits are exceeded."""
    
    def __init__(self, message: str = "Rate limit exceeded", retry_after: Optional[int] = None):
        super().__init__(
            message=message,
            error_type="rate_limit_error",
            status_code=429,
            details={"retry_after": retry_after}
        )


class FileUploadError(FileProcessingError):
    """Exception raised for file upload errors."""
    
    def __init__(self, message: str, file_name: Optional[str] = None, reason: Optional[str] = None):
        super().__init__(
            message=message,
            file_name=file_name,
            file_type=None
        )
        self.details.update({"reason": reason})


class FileTooLargeError(FileUploadError):
    """Exception raised when uploaded file exceeds size limits."""
    
    def __init__(self, file_size: int, max_size: int, file_name: Optional[str] = None):
        super().__init__(
            message=f"File size {file_size} bytes exceeds maximum allowed size of {max_size} bytes",
            file_name=file_name,
            reason="file_too_large"
        )
        self.details.update({
            "file_size": file_size,
            "max_size": max_size,
        })


class UnsupportedFileFormatError(FileUploadError):
    """Exception raised for unsupported file formats."""
    
    def __init__(self, file_extension: str, supported_formats: list, file_name: Optional[str] = None):
        super().__init__(
            message=f"File format '{file_extension}' is not supported. Supported formats: {', '.join(supported_formats)}",
            file_name=file_name,
            reason="unsupported_format"
        )
        self.details.update({
            "file_extension": file_extension,
            "supported_formats": supported_formats,
        })


class CorruptedFileError(FileProcessingError):
    """Exception raised when a file is corrupted or unreadable."""
    
    def __init__(self, file_name: Optional[str] = None, reason: Optional[str] = None):
        super().__init__(
            message="File appears to be corrupted or unreadable",
            file_name=file_name,
            file_type=None
        )
        self.details.update({"corruption_reason": reason})


class ColumnMappingError(ValidationError):
    """Exception raised for column mapping validation errors."""
    
    def __init__(self, message: str, column: Optional[str] = None, mapping_id: Optional[str] = None):
        super().__init__(message=message, field=column)
        self.details.update({"mapping_id": mapping_id})


class DataTypeConversionError(ImportError):
    """Exception raised for data type conversion errors during import."""
    
    def __init__(
        self,
        message: str,
        expected_type: str,
        actual_value: Any,
        row_number: Optional[int] = None,
        column: Optional[str] = None,
    ):
        super().__init__(
            message=message,
            row_number=row_number,
            column=column
        )
        self.details.update({
            "expected_type": expected_type,
            "actual_value": str(actual_value),
        })


class BatchProcessingError(ImportError):
    """Exception raised for batch processing errors."""
    
    def __init__(
        self,
        message: str,
        batch_number: Optional[int] = None,
        batch_size: Optional[int] = None,
        failed_rows: Optional[int] = None,
    ):
        super().__init__(message=message)
        self.details.update({
            "batch_number": batch_number,
            "batch_size": batch_size,
            "failed_rows": failed_rows,
        })


class SessionNotFoundError(ResourceNotFoundError):
    """Exception raised when an import session is not found."""
    
    def __init__(self, session_id: str):
        super().__init__(
            message=f"Import session '{session_id}' not found",
            resource_type="import_session",
            resource_id=session_id
        )


class SessionStateError(ETLException):
    """Exception raised for invalid session state operations."""
    
    def __init__(self, message: str, session_id: str, current_state: str, required_state: str):
        super().__init__(
            message=message,
            error_type="session_state_error",
            status_code=409,
            details={
                "session_id": session_id,
                "current_state": current_state,
                "required_state": required_state,
            }
        )


# Utility functions for exception handling

def handle_database_error(error: Exception, operation: str, table: Optional[str] = None) -> DatabaseError:
    """
    Convert database exceptions to structured DatabaseError.
    
    Args:
        error: Original database exception
        operation: Database operation that failed
        table: Table name if applicable
        
    Returns:
        DatabaseError: Structured database error
    """
    return DatabaseError(
        message=f"Database operation '{operation}' failed: {str(error)}",
        operation=operation,
        table=table
    )


def handle_file_processing_error(error: Exception, file_name: str) -> FileProcessingError:
    """
    Convert file processing exceptions to structured FileProcessingError.
    
    Args:
        error: Original file processing exception
        file_name: Name of the file being processed
        
    Returns:
        FileProcessingError: Structured file processing error
    """
    return FileProcessingError(
        message=f"Failed to process file '{file_name}': {str(error)}",
        file_name=file_name
    )


def handle_validation_error(error: Exception, field: Optional[str] = None) -> ValidationError:
    """
    Convert validation exceptions to structured ValidationError.
    
    Args:
        error: Original validation exception
        field: Field name that failed validation
        
    Returns:
        ValidationError: Structured validation error
    """
    return ValidationError(
        message=f"Validation failed: {str(error)}",
        field=field
    )