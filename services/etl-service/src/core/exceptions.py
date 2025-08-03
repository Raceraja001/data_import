"""
Custom Exception Classes
"""
from datetime import datetime
from typing import Any, Dict, Optional

class ETLException(Exception):
    """Base exception for ETL operations."""
    
    def __init__(
        self,
        message: str,
        error_type: str = "etl_error",
        status_code: int = 500,
        details: Optional[Dict[str, Any]] = None
    ):
        self.message = message
        self.error_type = error_type
        self.status_code = status_code
        self.details = details or {}
        self.timestamp = datetime.utcnow()
        super().__init__(self.message)

class FileProcessingError(ETLException):
    """Exception for file processing errors."""
    
    def __init__(self, message: str, file_path: str = None, **kwargs):
        super().__init__(message, error_type="file_processing_error", status_code=400, **kwargs)
        if file_path:
            self.details["file_path"] = file_path

class ValidationError(ETLException):
    """Exception for data validation errors."""
    
    def __init__(self, message: str, **kwargs):
        super().__init__(message, error_type="validation_error", status_code=422, **kwargs)

class SessionNotFoundError(ETLException):
    """Exception for session not found errors."""
    
    def __init__(self, session_id: str, **kwargs):
        message = f"Session {session_id} not found"
        super().__init__(message, error_type="session_not_found", status_code=404, **kwargs)
        self.details["session_id"] = session_id

class SessionStateError(ETLException):
    """Exception for invalid session state errors."""
    
    def __init__(self, session_id: str, message: str, **kwargs):
        super().__init__(message, error_type="session_state_error", status_code=400, **kwargs)
        self.details["session_id"] = session_id

class DataTransformationError(ETLException):
    """Exception for data transformation errors."""
    
    def __init__(self, message: str, **kwargs):
        super().__init__(message, error_type="transformation_error", status_code=422, **kwargs)

class WebSocketError(ETLException):
    """Exception for WebSocket errors."""
    
    def __init__(self, message: str, **kwargs):
        super().__init__(message, error_type="websocket_error", status_code=500, **kwargs)