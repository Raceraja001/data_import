"""
Health Check API Endpoints
"""
from fastapi import APIRouter
from src.core.database import database_manager

router = APIRouter()

@router.get("/")
async def health_check():
    """Basic health check."""
    db_healthy = await database_manager.health_check()
    
    return {
        "status": "healthy" if db_healthy else "unhealthy",
        "service": "etl-service",
        "version": "1.0.0",
        "database": "healthy" if db_healthy else "unhealthy"
    }