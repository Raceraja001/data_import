"""
Metrics Collection Middleware

This middleware automatically collects HTTP request metrics
for monitoring and observability using Prometheus.
"""

import time
from typing import Callable

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
import structlog

from src.core.metrics import metrics


logger = structlog.get_logger(__name__)


class MetricsMiddleware(BaseHTTPMiddleware):
    """
    Middleware to collect HTTP request metrics.
    
    This middleware automatically records:
    - Request count by method, endpoint, and status code
    - Request duration by method and endpoint
    - Error rates and response codes
    """
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """
        Process request with metrics collection.
        
        Args:
            request: Incoming HTTP request
            call_next: Next middleware or route handler
            
        Returns:
            Response: HTTP response
        """
        # Record start time
        start_time = time.time()
        
        # Extract request information
        method = request.method
        path = request.url.path
        
        # Normalize endpoint path for metrics (remove dynamic segments)
        endpoint = self._normalize_endpoint(path)
        
        try:
            # Process request
            response = await call_next(request)
            
            # Calculate duration
            duration = time.time() - start_time
            
            # Record metrics
            metrics.record_http_request(
                method=method,
                endpoint=endpoint,
                status_code=response.status_code,
                duration=duration
            )
            
            return response
            
        except Exception as e:
            # Calculate duration for failed requests
            duration = time.time() - start_time
            
            # Record error metrics
            metrics.record_http_request(
                method=method,
                endpoint=endpoint,
                status_code=500,  # Internal server error
                duration=duration
            )
            
            logger.error(
                "Request processing failed",
                method=method,
                endpoint=endpoint,
                duration=duration,
                error=str(e)
            )
            
            # Re-raise the exception
            raise
    
    def _normalize_endpoint(self, path: str) -> str:
        """
        Normalize endpoint path for metrics collection.
        
        Replaces dynamic path segments (UUIDs, IDs) with placeholders
        to avoid high cardinality in metrics.
        
        Args:
            path: Original request path
            
        Returns:
            str: Normalized endpoint path
        """
        import re
        
        # Replace UUIDs with placeholder
        path = re.sub(
            r'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',
            '/{uuid}',
            path,
            flags=re.IGNORECASE
        )
        
        # Replace numeric IDs with placeholder
        path = re.sub(r'/\d+', '/{id}', path)
        
        # Replace other common dynamic segments
        path = re.sub(r'/[^/]+\.(xlsx|xls|csv)$', '/{filename}', path, flags=re.IGNORECASE)
        
        return path