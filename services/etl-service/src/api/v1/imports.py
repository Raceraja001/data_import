"""
Data Import API Endpoints

This module handles data import operations including
import execution, progress tracking, and status management.
"""

from fastapi import APIRouter
import structlog


logger = structlog.get_logger(__name__)
router = APIRouter()


@router.post("/")
async def start_import():
    """
    Start data import operation.
    
    This endpoint will be implemented in the next task.
    """
    return {"message": "Import endpoint - to be implemented"}