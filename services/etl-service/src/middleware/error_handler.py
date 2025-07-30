"""
Error Handler Middleware

This middleware provides centralized error handling and logging
for all unhandled exceptions in the ETL service.
"""

import traceback
from typing import Callable

from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
import structlog

from src.core.exceptions import ETLException
from src.middleware.correlation import get_correlation_id


logger = structlog.get_logger(__name__)


class ErrorHandlerMiddleware(BaseHTTPMiddleware):
    """
    Middleware to handle unhandled exceptions and provide consistent error responses.
    
    This middleware:
    1. Catches all unhandled exceptions
    2. Logs errors with context information
    3. Returns structured error responses
    4. Maintains correlation IDs for tracing
    """
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """
        Process request with error handling.
        
        Args:
            request: Incoming HTTP request
            call_next: Next middleware or route handler
            
        Returns:
            Response: HTTP response or error response
        """
        try:
            return await call_next(request)
            
        except ETLException as e:
            # Handle known ETL exceptions
            return await self._handle_etl_exception(request, e)
            
        except Exception as e:
            # Handle unexpected exceptions
            return await self._handle_unexpected_exception(request, e)
    
    async def _handle_etl_exception(self, request: Request, exc: ETLException) -> JSONResponse:
        """
        Handle known ETL exceptions.
        
        Args:
            request: HTTP request
            exc: ETL exception
            
        Returns:
            JSONResponse: Structured error response
        """
        correlation_id = get_correlation_id()
        
        logger.error(
            "ETL exception occurred",
            error_type=exc.error_type,
            error_message=exc.message,
            status_code=exc.status_code,
            details=exc.details,
            path=request.url.path,
            method=request.method,
            correlation_id=correlation_id,
        )
        
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": exc.error_type,
                "message": exc.message,
                "details": exc.details,
                "timestamp": exc.timestamp.isoformat(),
                "path": request.url.path,
                "correlation_id": correlation_id,
            }
        )
    
    async def _handle_unexpected_exception(self, request: Request, exc: Exception) -> JSONResponse:
        """
        Handle unexpected exceptions.
        
        Args:
            request: HTTP request
            exc: Unexpected exception
            
        Returns:
            JSONResponse: Generic error response
        """
        correlation_id = get_correlation_id()
        
        # Log full traceback for debugging
        logger.error(
            "Unexpected exception occurred",
            error_type=exc.__class__.__name__,
            error_message=str(exc),
            traceback=traceback.format_exc(),
            path=request.url.path,
            method=request.method,
            correlation_id=correlation_id,
        )
        
        # Return generic error response (don't expose internal details)
        return JSONResponse(
            status_code=500,
            content={
                "error": "internal_server_error",
                "message": "An unexpected error occurred",
                "timestamp": "2024-01-01T00:00:00Z",  # This would be actual timestamp
                "path": request.url.path,
                "correlation_id": correlation_id,
            }
        )