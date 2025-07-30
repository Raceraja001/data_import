"""
File Upload API Endpoints

This module handles Excel file uploads and initial processing
for the ETL service.
"""

from fastapi import APIRouter
import structlog


logger = structlog.get_logger(__name__)
router = APIRouter()


@router.post("/")
async def upload_file():
    """
    Upload Excel file for processing.
    
    This endpoint will be implemented in the next task.
    """
    return {"message": "File upload endpoint - to be implemented"}