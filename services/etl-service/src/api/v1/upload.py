"""
File Upload API Endpoints

This module handles Excel file uploads and initial processing
for the ETL service.
"""

import time
import uuid
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
import structlog

from src.core.database import get_db_session
from src.core.exceptions import (
    FileUploadError, FileTooLargeError, UnsupportedFileFormatError,
    FileProcessingError, CorruptedFileError
)
from src.middleware.auth import get_current_user, CurrentUser
from src.models.upload import (
    FileUploadResponse, FileProcessingResult, ExcelColumnInfo,
    FileUploadError as FileUploadErrorModel, ProcessingStage,
    FileListResponse, FileDownloadResponse, FileDeleteResponse
)
from src.services.file_storage import file_storage_service
from src.services.excel_processor import excel_processor_service
from src.services.session_service import SessionService
from src.models.session import ImportSessionCreate


logger = structlog.get_logger(__name__)
router = APIRouter()


@router.post("/", response_model=FileUploadResponse)
async def upload_file(
    file: UploadFile = File(..., description="Excel file to upload"),
    description: Optional[str] = Form(None, description="Optional file description"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Upload Excel file for processing.
    
    This endpoint handles file upload, validation, and initial processing
    to extract metadata and generate a preview of the data.
    
    Args:
        file: Uploaded Excel file
        description: Optional description for the file
        current_user: Current authenticated user
        
    Returns:
        FileUploadResponse: Upload result with processing information
        
    Raises:
        HTTPException: If upload or processing fails
    """
    session_id = str(uuid.uuid4())
    start_time = time.time()
    
    try:
        logger.info(
            "File upload started",
            session_id=session_id,
            file_name=file.filename,
            content_type=file.content_type,
            user_id=current_user.user_id
        )
        
        # Validate file
        if not file.filename:
            raise FileUploadError(
                message="File name is required",
                reason="missing_filename"
            )
        
        # Read file content
        file_content = await file.read()
        
        # Upload file to storage
        upload_result = await file_storage_service.upload_file(
            file_data=file_content,
            original_filename=file.filename,
            user_id=current_user.user_id,
            content_type=file.content_type
        )
        
        # Process Excel file
        excel_info = await excel_processor_service.process_excel_file(
            file_data=file_content,
            file_name=file.filename
        )
        
        # Convert to response models
        columns = [
            ExcelColumnInfo(**col.to_dict())
            for col in excel_info.columns
        ]
        
        processing_result = FileProcessingResult(
            file_name=excel_info.file_name,
            sheet_names=excel_info.sheet_names,
            active_sheet=excel_info.active_sheet,
            total_rows=excel_info.total_rows,
            total_columns=excel_info.total_columns,
            columns=columns,
            sample_data=excel_info.sample_data,
            file_size=excel_info.file_size,
            processing_time_ms=int((time.time() - start_time) * 1000)
        )
        
        # Create import session
        session_service = SessionService(db)
        session_data = ImportSessionCreate(
            file_name=upload_result["original_filename"],
            file_path=upload_result["file_path"],
            file_size=upload_result["file_size"],
            content_type=upload_result["content_type"],
            sheet_names=excel_info.sheet_names,
            sheet_name=excel_info.active_sheet,
            total_rows=excel_info.total_rows,
            total_columns=excel_info.total_columns,
            column_info=[col.to_dict() for col in excel_info.columns],
            sample_data=excel_info.sample_data,
            data_quality_report=excel_info.data_quality_report
        )
        
        import_session = await session_service.create_session(
            user_id=current_user.user_id,
            session_data=session_data,
            organization_id=current_user.organization_id
        )
        
        response = FileUploadResponse(
            session_id=str(import_session.id),
            file_name=upload_result["original_filename"],
            file_size=upload_result["file_size"],
            file_path=upload_result["file_path"],
            content_type=upload_result["content_type"],
            upload_timestamp=upload_result["upload_timestamp"],
            processing_result=processing_result
        )
        
        logger.info(
            "File upload completed successfully",
            session_id=session_id,
            file_name=file.filename,
            processing_time_ms=processing_result.processing_time_ms,
            user_id=current_user.user_id
        )
        
        return response
        
    except (FileTooLargeError, UnsupportedFileFormatError, CorruptedFileError) as e:
        logger.warning(
            "File validation failed",
            session_id=session_id,
            error=str(e),
            file_name=file.filename
        )
        raise HTTPException(
            status_code=e.status_code,
            detail={
                "error": e.error_type,
                "message": e.message,
                "details": e.details
            }
        )
    except (FileUploadError, FileProcessingError) as e:
        logger.error(
            "File processing failed",
            session_id=session_id,
            error=str(e),
            file_name=file.filename
        )
        raise HTTPException(
            status_code=e.status_code,
            detail={
                "error": e.error_type,
                "message": e.message,
                "details": e.details
            }
        )
    except Exception as e:
        logger.error(
            "Unexpected error during file upload",
            session_id=session_id,
            error=str(e),
            file_name=file.filename
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "error": "upload_failed",
                "message": "An unexpected error occurred during file upload",
                "session_id": session_id
            }
        )


@router.get("/files", response_model=FileListResponse)
async def list_user_files(
    current_user: CurrentUser = Depends(get_current_user)
):
    """
    List all files uploaded by the current user.
    
    Args:
        current_user: Current authenticated user
        
    Returns:
        FileListResponse: List of user files
    """
    try:
        files = await file_storage_service.list_user_files(current_user.user_id)
        
        total_size = sum(file_info.get("file_size", 0) for file_info in files)
        
        logger.info(
            "Listed user files",
            user_id=current_user.user_id,
            file_count=len(files),
            total_size=total_size
        )
        
        return FileListResponse(
            files=files,
            total_count=len(files),
            total_size=total_size
        )
        
    except Exception as e:
        logger.error(
            "Failed to list user files",
            user_id=current_user.user_id,
            error=str(e)
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve file list"
        )


@router.get("/files/{file_path:path}/download", response_model=FileDownloadResponse)
async def get_file_download_url(
    file_path: str,
    current_user: CurrentUser = Depends(get_current_user)
):
    """
    Generate a presigned URL for file download.
    
    Args:
        file_path: Path to the file in storage
        current_user: Current authenticated user
        
    Returns:
        FileDownloadResponse: Download URL and file information
    """
    try:
        # Verify file belongs to user
        if not file_path.startswith(f"uploads/{current_user.user_id}/"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied to file"
            )
        
        # Generate presigned URL
        download_url = await file_storage_service.generate_presigned_url(file_path)
        
        # Get file metadata (this would typically come from database)
        # For now, extract from file path
        file_name = file_path.split("/")[-1]
        
        logger.info(
            "Generated file download URL",
            file_path=file_path,
            user_id=current_user.user_id
        )
        
        return FileDownloadResponse(
            download_url=download_url,
            expires_at=datetime.utcnow() + timedelta(hours=1),
            file_name=file_name,
            file_size=0  # Would be retrieved from metadata
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            "Failed to generate download URL",
            file_path=file_path,
            user_id=current_user.user_id,
            error=str(e)
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate download URL"
        )


@router.delete("/files/{file_path:path}", response_model=FileDeleteResponse)
async def delete_file(
    file_path: str,
    current_user: CurrentUser = Depends(get_current_user)
):
    """
    Delete a file from storage.
    
    Args:
        file_path: Path to the file in storage
        current_user: Current authenticated user
        
    Returns:
        FileDeleteResponse: Deletion result
    """
    try:
        # Verify file belongs to user
        if not file_path.startswith(f"uploads/{current_user.user_id}/"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied to file"
            )
        
        # Delete file
        success = await file_storage_service.delete_file(file_path)
        
        logger.info(
            "File deleted",
            file_path=file_path,
            user_id=current_user.user_id,
            success=success
        )
        
        return FileDeleteResponse(
            success=success,
            message="File deleted successfully" if success else "File deletion failed"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            "Failed to delete file",
            file_path=file_path,
            user_id=current_user.user_id,
            error=str(e)
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete file"
        )


@router.post("/validate")
async def validate_file(
    file: UploadFile = File(..., description="File to validate"),
    current_user: CurrentUser = Depends(get_current_user)
):
    """
    Validate a file without uploading it.
    
    This endpoint performs file validation checks without storing the file.
    Useful for client-side validation feedback.
    
    Args:
        file: File to validate
        current_user: Current authenticated user
        
    Returns:
        Validation result
    """
    try:
        if not file.filename:
            raise FileUploadError(
                message="File name is required",
                reason="missing_filename"
            )
        
        # Read file content for validation
        file_content = await file.read()
        
        # Validate file size and format
        file_storage_service.validate_file(file.filename, len(file_content))
        
        # Validate Excel file structure
        await excel_processor_service.validate_excel_file(file_content, file.filename)
        
        logger.info(
            "File validation passed",
            file_name=file.filename,
            file_size=len(file_content),
            user_id=current_user.user_id
        )
        
        return {
            "valid": True,
            "message": "File validation passed",
            "file_name": file.filename,
            "file_size": len(file_content)
        }
        
    except (FileTooLargeError, UnsupportedFileFormatError, CorruptedFileError) as e:
        logger.warning(
            "File validation failed",
            error=str(e),
            file_name=file.filename
        )
        return JSONResponse(
            status_code=e.status_code,
            content={
                "valid": False,
                "error": e.error_type,
                "message": e.message,
                "details": e.details
            }
        )
    except Exception as e:
        logger.error(
            "Unexpected error during file validation",
            error=str(e),
            file_name=file.filename
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="File validation failed"
        )


@router.post("/analyze-quality")
async def analyze_file_quality(
    file: UploadFile = File(..., description="Excel file to analyze"),
    sheet_name: Optional[str] = Form(None, description="Specific sheet to analyze"),
    current_user: CurrentUser = Depends(get_current_user)
):
    """
    Analyze data quality of an Excel file without uploading it.
    
    This endpoint performs comprehensive data quality analysis including
    completeness, consistency, validity checks, and recommendations.
    
    Args:
        file: Excel file to analyze
        sheet_name: Specific sheet to analyze (optional)
        current_user: Current authenticated user
        
    Returns:
        Data quality analysis report
    """
    try:
        if not file.filename:
            raise FileUploadError(
                message="File name is required",
                reason="missing_filename"
            )
        
        # Read file content
        file_content = await file.read()
        
        # Validate file first
        file_storage_service.validate_file(file.filename, len(file_content))
        await excel_processor_service.validate_excel_file(file_content, file.filename)
        
        # Perform data quality analysis
        quality_report = await excel_processor_service.analyze_data_quality(
            file_data=file_content,
            file_name=file.filename,
            sheet_name=sheet_name
        )
        
        logger.info(
            "Data quality analysis completed",
            file_name=file.filename,
            sheet_name=sheet_name,
            overall_score=quality_report.get("scores", {}).get("overall", 0),
            user_id=current_user.user_id
        )
        
        return {
            "file_name": file.filename,
            "sheet_name": sheet_name,
            "analysis_timestamp": datetime.utcnow().isoformat(),
            "quality_report": quality_report
        }
        
    except (FileTooLargeError, UnsupportedFileFormatError, CorruptedFileError) as e:
        logger.warning(
            "File validation failed during quality analysis",
            error=str(e),
            file_name=file.filename
        )
        return JSONResponse(
            status_code=e.status_code,
            content={
                "valid": False,
                "error": e.error_type,
                "message": e.message,
                "details": e.details
            }
        )
    except Exception as e:
        logger.error(
            "Unexpected error during quality analysis",
            error=str(e),
            file_name=file.filename
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Data quality analysis failed"
        )