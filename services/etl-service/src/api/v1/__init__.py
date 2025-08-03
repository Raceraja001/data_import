"""
API v1 Package

This package contains all version 1 API endpoints for the ETL service.
"""

from fastapi import APIRouter

from src.api.v1 import health, upload, sessions, imports, websocket


# Create main API router
router = APIRouter()

# Include sub-routers
router.include_router(health.router, prefix="/health", tags=["Health"])
router.include_router(upload.router, prefix="/upload", tags=["File Upload"])
router.include_router(sessions.router, prefix="/sessions", tags=["Import Sessions"])
router.include_router(imports.router, prefix="/imports", tags=["Data Import"])
router.include_router(websocket.router, prefix="/websocket", tags=["Real-time Communication"])