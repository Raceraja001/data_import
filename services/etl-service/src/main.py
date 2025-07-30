"""
ETL Service Main Application

This is the main FastAPI application for the ETL Data Import Service.
It handles Excel file uploads, column mapping, and data import operations.
"""

import logging
from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
import structlog

from src.api.v1 import router as api_v1_router
from src.core.config import get_settings
from src.core.database import database_manager
from src.core.exceptions import ETLException
from src.core.logging import setup_logging
from src.core.metrics import setup_metrics
from src.middleware.auth import AuthMiddleware
from src.middleware.correlation import CorrelationMiddleware
from src.middleware.error_handler import ErrorHandlerMiddleware
from src.middleware.metrics import MetricsMiddleware


# Setup structured logging
setup_logging()
logger = structlog.get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """
    Application lifespan manager.
    
    Handles startup and shutdown events for the FastAPI application.
    """
    settings = get_settings()
    
    # Startup
    logger.info("Starting ETL Service", version="1.0.0", environment=settings.environment)
    
    try:
        # Initialize database connections
        await database_manager.connect()
        logger.info("Database connections established")
        
        # Setup metrics
        setup_metrics()
        logger.info("Metrics collection initialized")
        
        # Additional startup tasks can be added here
        
        yield
        
    except Exception as e:
        logger.error("Failed to start ETL Service", error=str(e))
        raise
    finally:
        # Shutdown
        logger.info("Shutting down ETL Service")
        
        # Close database connections
        await database_manager.disconnect()
        logger.info("Database connections closed")


# Create FastAPI application
app = FastAPI(
    title="ETL Data Import Service",
    description="Microservice for Excel file upload, column mapping, and data import operations",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# Get settings
settings = get_settings()

# Add middleware (order matters - last added is executed first)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=settings.allowed_hosts,
)

app.add_middleware(MetricsMiddleware)
app.add_middleware(ErrorHandlerMiddleware)
app.add_middleware(CorrelationMiddleware)
app.add_middleware(AuthMiddleware)

# Include API routers
app.include_router(
    api_v1_router,
    prefix="/api/v1",
    tags=["ETL Operations"],
)


@app.get("/health", tags=["Health"])
async def health_check():
    """
    Health check endpoint for monitoring and load balancers.
    
    Returns:
        dict: Health status information
    """
    try:
        # Check database connectivity
        is_db_healthy = await database_manager.health_check()
        
        return {
            "status": "healthy" if is_db_healthy else "unhealthy",
            "service": "etl-service",
            "version": "1.0.0",
            "database": "healthy" if is_db_healthy else "unhealthy",
            "environment": settings.environment,
        }
    except Exception as e:
        logger.error("Health check failed", error=str(e))
        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "service": "etl-service",
                "version": "1.0.0",
                "error": str(e),
                "environment": settings.environment,
            }
        )


@app.get("/metrics", tags=["Monitoring"])
async def metrics():
    """
    Prometheus metrics endpoint.
    
    Returns:
        Response: Prometheus formatted metrics
    """
    from prometheus_client import generate_latest, CONTENT_TYPE_LATEST
    from fastapi import Response
    
    return Response(
        generate_latest(),
        media_type=CONTENT_TYPE_LATEST
    )


@app.exception_handler(ETLException)
async def etl_exception_handler(request: Request, exc: ETLException):
    """
    Global exception handler for ETL-specific exceptions.
    
    Args:
        request: The FastAPI request object
        exc: The ETL exception that was raised
        
    Returns:
        JSONResponse: Formatted error response
    """
    logger.error(
        "ETL exception occurred",
        error_type=exc.__class__.__name__,
        error_message=str(exc),
        path=request.url.path,
        method=request.method,
    )
    
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.error_type,
            "message": exc.message,
            "details": exc.details,
            "timestamp": exc.timestamp.isoformat(),
            "path": request.url.path,
        }
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """
    Global exception handler for unexpected exceptions.
    
    Args:
        request: The FastAPI request object
        exc: The exception that was raised
        
    Returns:
        JSONResponse: Formatted error response
    """
    logger.error(
        "Unexpected exception occurred",
        error_type=exc.__class__.__name__,
        error_message=str(exc),
        path=request.url.path,
        method=request.method,
    )
    
    return JSONResponse(
        status_code=500,
        content={
            "error": "internal_server_error",
            "message": "An unexpected error occurred",
            "timestamp": "2024-01-01T00:00:00Z",  # This would be actual timestamp
            "path": request.url.path,
        }
    )


if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "src.main:app",
        host="0.0.0.0",
        port=8001,
        reload=True,
        log_config=None,  # Use our custom logging configuration
    )