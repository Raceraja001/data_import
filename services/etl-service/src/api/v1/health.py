"""
Health Check API Endpoints

This module provides health check endpoints for monitoring
and load balancer health checks.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
import structlog

from src.core.database import get_db_session
from src.core.config import get_settings


logger = structlog.get_logger(__name__)
router = APIRouter()


@router.get("/")
async def health_check():
    """
    Basic health check endpoint.
    
    Returns:
        dict: Basic health status
    """
    settings = get_settings()
    
    return {
        "status": "healthy",
        "service": "etl-service",
        "version": "1.0.0",
        "environment": settings.environment,
    }


@router.get("/detailed")
async def detailed_health_check(db: AsyncSession = Depends(get_db_session)):
    """
    Detailed health check with dependency verification.
    
    Args:
        db: Database session for connectivity check
        
    Returns:
        dict: Detailed health status including dependencies
    """
    settings = get_settings()
    health_status = {
        "status": "healthy",
        "service": "etl-service",
        "version": "1.0.0",
        "environment": settings.environment,
        "checks": {}
    }
    
    # Check database connectivity
    try:
        from sqlalchemy import text
        result = await db.execute(text("SELECT 1"))
        health_status["checks"]["database"] = {
            "status": "healthy",
            "response_time_ms": 0  # This would be actual response time
        }
    except Exception as e:
        logger.error("Database health check failed", error=str(e))
        health_status["checks"]["database"] = {
            "status": "unhealthy",
            "error": str(e)
        }
        health_status["status"] = "unhealthy"
    
    # Check Redis connectivity (placeholder)
    try:
        # This would be actual Redis health check
        health_status["checks"]["redis"] = {
            "status": "healthy",
            "response_time_ms": 0
        }
    except Exception as e:
        logger.error("Redis health check failed", error=str(e))
        health_status["checks"]["redis"] = {
            "status": "unhealthy",
            "error": str(e)
        }
        health_status["status"] = "unhealthy"
    
    # Check file storage (placeholder)
    try:
        # This would be actual file storage health check
        health_status["checks"]["file_storage"] = {
            "status": "healthy",
            "response_time_ms": 0
        }
    except Exception as e:
        logger.error("File storage health check failed", error=str(e))
        health_status["checks"]["file_storage"] = {
            "status": "unhealthy",
            "error": str(e)
        }
        health_status["status"] = "unhealthy"
    
    return health_status


@router.get("/ready")
async def readiness_check(db: AsyncSession = Depends(get_db_session)):
    """
    Kubernetes readiness probe endpoint.
    
    Args:
        db: Database session for connectivity check
        
    Returns:
        dict: Readiness status
    """
    try:
        from sqlalchemy import text
        await db.execute(text("SELECT 1"))
        
        return {
            "status": "ready",
            "service": "etl-service"
        }
    except Exception as e:
        logger.error("Readiness check failed", error=str(e))
        return {
            "status": "not_ready",
            "service": "etl-service",
            "error": str(e)
        }


@router.get("/live")
async def liveness_check():
    """
    Kubernetes liveness probe endpoint.
    
    Returns:
        dict: Liveness status
    """
    return {
        "status": "alive",
        "service": "etl-service"
    }