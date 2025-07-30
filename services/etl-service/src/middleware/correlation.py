"""
Correlation ID Middleware

This middleware adds correlation IDs to all requests for distributed tracing
and ensures consistent request tracking across microservices.
"""

import uuid
from contextvars import ContextVar
from typing import Callable

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
import structlog


# Context variable for correlation ID
correlation_id_var: ContextVar[str] = ContextVar('correlation_id')

logger = structlog.get_logger(__name__)


class CorrelationMiddleware(BaseHTTPMiddleware):
    """
    Middleware to handle correlation IDs for request tracing.
    
    This middleware:
    1. Extracts correlation ID from request headers
    2. Generates new correlation ID if not present
    3. Sets correlation ID in context for logging
    4. Adds correlation ID to response headers
    """
    
    def __init__(self, app, header_name: str = "X-Correlation-ID"):
        """
        Initialize correlation middleware.
        
        Args:
            app: FastAPI application instance
            header_name: Header name for correlation ID
        """
        super().__init__(app)
        self.header_name = header_name
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """
        Process request with correlation ID handling.
        
        Args:
            request: Incoming HTTP request
            call_next: Next middleware or route handler
            
        Returns:
            Response: HTTP response with correlation ID header
        """
        # Extract or generate correlation ID
        correlation_id = request.headers.get(self.header_name)
        if not correlation_id:
            correlation_id = str(uuid.uuid4())
        
        # Set correlation ID in context
        correlation_id_var.set(correlation_id)
        
        # Add correlation ID to request state for access in route handlers
        request.state.correlation_id = correlation_id
        
        # Process request
        response = await call_next(request)
        
        # Add correlation ID to response headers
        response.headers[self.header_name] = correlation_id
        
        return response


def get_correlation_id() -> str:
    """
    Get the current correlation ID from context.
    
    Returns:
        str: Current correlation ID or 'unknown' if not set
    """
    try:
        return correlation_id_var.get()
    except LookupError:
        return "unknown"


def set_correlation_id(correlation_id: str) -> None:
    """
    Set the correlation ID in context.
    
    Args:
        correlation_id: Correlation ID to set
    """
    correlation_id_var.set(correlation_id)