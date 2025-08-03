"""
Import Sessions API Endpoints

This module handles import session management including
session creation, retrieval, and status updates.
"""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Body, status
from sqlalchemy.ext.asyncio import AsyncSession
import structlog

from src.core.database import get_db_session
from src.core.exceptions import (
    ResourceNotFoundError, SessionStateError, DatabaseError, ValidationError
)
from src.middleware.auth import get_current_user, CurrentUser
from src.models.session import (
    ImportSessionStatus, ImportSessionUpdate, ImportSessionResponse,
    SessionListResponse, SessionStatsResponse, ImportProgressResponse,
    ColumnMappingCreate, ColumnMappingResponse
)
from src.services.session_service import SessionService
from src.services.column_mapping_service import ColumnMappingService


logger = structlog.get_logger(__name__)
router = APIRouter()


@router.get("/", response_model=SessionListResponse)
async def list_sessions(
    status: Optional[ImportSessionStatus] = Query(None, description="Filter by session status"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(20, ge=1, le=100, description="Items per page"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    List import sessions for the current user.
    
    Args:
        status: Optional status filter
        page: Page number (1-based)
        limit: Items per page
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        SessionListResponse: Paginated list of sessions
    """
    try:
        session_service = SessionService(db)
        
        sessions = await session_service.list_sessions(
            user_id=current_user.user_id,
            organization_id=current_user.organization_id,
            status=status,
            page=page,
            limit=limit
        )
        
        logger.info(
            "Listed import sessions",
            user_id=current_user.user_id,
            status_filter=status,
            page=page,
            limit=limit,
            total_count=sessions.total_count
        )
        
        return sessions
        
    except Exception as e:
        logger.error(
            "Failed to list import sessions",
            error=str(e),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve import sessions"
        )


@router.get("/stats", response_model=SessionStatsResponse)
async def get_session_stats(
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Get import session statistics for the current user.
    
    Args:
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        SessionStatsResponse: Session statistics
    """
    try:
        session_service = SessionService(db)
        
        stats = await session_service.get_session_stats(
            user_id=current_user.user_id,
            organization_id=current_user.organization_id
        )
        
        logger.info(
            "Retrieved session statistics",
            user_id=current_user.user_id,
            total_sessions=stats.total_sessions,
            success_rate=stats.success_rate
        )
        
        return stats
        
    except Exception as e:
        logger.error(
            "Failed to get session statistics",
            error=str(e),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve session statistics"
        )


@router.get("/{session_id}", response_model=ImportSessionResponse)
async def get_session(
    session_id: UUID,
    include_mappings: bool = Query(False, description="Include column mappings"),
    include_errors: bool = Query(False, description="Include import errors"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Get a specific import session.
    
    Args:
        session_id: Session ID
        include_mappings: Whether to include column mappings
        include_errors: Whether to include import errors
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        ImportSessionResponse: Session information
    """
    try:
        session_service = SessionService(db)
        
        session = await session_service.get_session(
            session_id=session_id,
            user_id=current_user.user_id,
            include_mappings=include_mappings,
            include_errors=include_errors
        )
        
        logger.info(
            "Retrieved import session",
            session_id=str(session_id),
            user_id=current_user.user_id,
            status=session.status
        )
        
        return session
        
    except ResourceNotFoundError as e:
        logger.warning(
            "Import session not found",
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        logger.error(
            "Failed to get import session",
            error=str(e),
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve import session"
        )


@router.put("/{session_id}", response_model=ImportSessionResponse)
async def update_session(
    session_id: UUID,
    update_data: ImportSessionUpdate,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Update an import session.
    
    Args:
        session_id: Session ID
        update_data: Update data
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        ImportSessionResponse: Updated session information
    """
    try:
        session_service = SessionService(db)
        
        session = await session_service.update_session(
            session_id=session_id,
            user_id=current_user.user_id,
            update_data=update_data
        )
        
        logger.info(
            "Updated import session",
            session_id=str(session_id),
            user_id=current_user.user_id,
            status=session.status
        )
        
        return session
        
    except ResourceNotFoundError as e:
        logger.warning(
            "Import session not found for update",
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except SessionStateError as e:
        logger.warning(
            "Invalid session state transition",
            session_id=str(session_id),
            error=str(e)
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e)
        )
    except Exception as e:
        logger.error(
            "Failed to update import session",
            error=str(e),
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update import session"
        )


@router.delete("/{session_id}")
async def delete_session(
    session_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Delete an import session.
    
    Args:
        session_id: Session ID
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        Success message
    """
    try:
        session_service = SessionService(db)
        
        success = await session_service.delete_session(
            session_id=session_id,
            user_id=current_user.user_id
        )
        
        logger.info(
            "Deleted import session",
            session_id=str(session_id),
            user_id=current_user.user_id,
            success=success
        )
        
        return {
            "message": "Import session deleted successfully",
            "session_id": str(session_id),
            "deleted": success
        }
        
    except ResourceNotFoundError as e:
        logger.warning(
            "Import session not found for deletion",
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except SessionStateError as e:
        logger.warning(
            "Cannot delete active session",
            session_id=str(session_id),
            error=str(e)
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e)
        )
    except Exception as e:
        logger.error(
            "Failed to delete import session",
            error=str(e),
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete import session"
        )


@router.get("/{session_id}/progress", response_model=ImportProgressResponse)
async def get_session_progress(
    session_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Get import progress for a session.
    
    Args:
        session_id: Session ID
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        ImportProgressResponse: Progress information
    """
    try:
        session_service = SessionService(db)
        
        # Get session first to verify access
        session = await session_service.get_session(
            session_id=session_id,
            user_id=current_user.user_id
        )
        
        # Create progress response from session data
        progress = ImportProgressResponse(
            session_id=session_id,
            status=session.status,
            total_rows=session.total_rows or 0,
            processed_rows=session.processed_rows,
            successful_rows=session.successful_rows,
            failed_rows=session.failed_rows,
            progress_percentage=0.0,
            estimated_time_remaining=None,
            current_batch=None,
            errors_count=0,  # Would need to query import_errors table
            last_updated=session.updated_at
        )
        
        # Calculate progress percentage
        if session.total_rows and session.total_rows > 0:
            progress.progress_percentage = round(
                (session.processed_rows / session.total_rows) * 100, 2
            )
        
        logger.debug(
            "Retrieved session progress",
            session_id=str(session_id),
            progress_percentage=progress.progress_percentage
        )
        
        return progress
        
    except ResourceNotFoundError as e:
        logger.warning(
            "Import session not found for progress",
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        logger.error(
            "Failed to get session progress",
            error=str(e),
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve session progress"
        )


@router.post("/{session_id}/cancel")
async def cancel_session(
    session_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Cancel an import session.
    
    Args:
        session_id: Session ID
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        Success message
    """
    try:
        session_service = SessionService(db)
        
        # Update session status to cancelled
        update_data = ImportSessionUpdate(status=ImportSessionStatus.CANCELLED)
        session = await session_service.update_session(
            session_id=session_id,
            user_id=current_user.user_id,
            update_data=update_data
        )
        
        logger.info(
            "Cancelled import session",
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        
        return {
            "message": "Import session cancelled successfully",
            "session_id": str(session_id),
            "status": session.status
        }
        
    except ResourceNotFoundError as e:
        logger.warning(
            "Import session not found for cancellation",
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except SessionStateError as e:
        logger.warning(
            "Cannot cancel session in current state",
            session_id=str(session_id),
            error=str(e)
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e)
        )
    except Exception as e:
        logger.error(
            "Failed to cancel import session",
            error=str(e),
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to cancel import session"
        )


# Column Mapping Endpoints

@router.post("/{session_id}/mappings", response_model=List[ColumnMappingResponse])
async def create_column_mappings(
    session_id: UUID,
    mappings: List[ColumnMappingCreate] = Body(..., description="Column mappings to create"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Create column mappings for a session.
    
    Args:
        session_id: Session ID
        mappings: List of column mappings to create
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        List[ColumnMappingResponse]: Created mappings
    """
    try:
        mapping_service = ColumnMappingService(db)
        
        created_mappings = await mapping_service.create_mappings(
            session_id=session_id,
            user_id=current_user.user_id,
            mappings=mappings
        )
        
        logger.info(
            "Created column mappings",
            session_id=str(session_id),
            user_id=current_user.user_id,
            mapping_count=len(created_mappings)
        )
        
        return created_mappings
        
    except ResourceNotFoundError as e:
        logger.warning(
            "Session not found for mapping creation",
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except (SessionStateError, ValidationError) as e:
        logger.warning(
            "Invalid mapping creation request",
            session_id=str(session_id),
            error=str(e)
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(
            "Failed to create column mappings",
            error=str(e),
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create column mappings"
        )


@router.get("/{session_id}/mappings", response_model=List[ColumnMappingResponse])
async def get_column_mappings(
    session_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Get column mappings for a session.
    
    Args:
        session_id: Session ID
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        List[ColumnMappingResponse]: Column mappings
    """
    try:
        mapping_service = ColumnMappingService(db)
        
        mappings = await mapping_service.get_mappings(
            session_id=session_id,
            user_id=current_user.user_id
        )
        
        logger.debug(
            "Retrieved column mappings",
            session_id=str(session_id),
            mapping_count=len(mappings)
        )
        
        return mappings
        
    except ResourceNotFoundError as e:
        logger.warning(
            "Session not found for mapping retrieval",
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except Exception as e:
        logger.error(
            "Failed to get column mappings",
            error=str(e),
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve column mappings"
        )


@router.post("/{session_id}/mappings/auto", response_model=List[ColumnMappingResponse])
async def generate_auto_mappings(
    session_id: UUID,
    target_table_name: str = Body(..., description="Target table name"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Generate automatic column mappings based on column names and types.
    
    Args:
        session_id: Session ID
        target_table_name: Target table name for field naming
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        List[ColumnMappingResponse]: Generated mappings
    """
    try:
        mapping_service = ColumnMappingService(db)
        
        auto_mappings = await mapping_service.generate_auto_mappings(
            session_id=session_id,
            user_id=current_user.user_id,
            target_table_name=target_table_name
        )
        
        logger.info(
            "Generated auto column mappings",
            session_id=str(session_id),
            user_id=current_user.user_id,
            target_table=target_table_name,
            mapping_count=len(auto_mappings)
        )
        
        return auto_mappings
        
    except ResourceNotFoundError as e:
        logger.warning(
            "Session not found for auto mapping",
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except (SessionStateError, ValidationError) as e:
        logger.warning(
            "Invalid auto mapping request",
            session_id=str(session_id),
            error=str(e)
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(
            "Failed to generate auto mappings",
            error=str(e),
            session_id=str(session_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate auto mappings"
        )


@router.put("/mappings/{mapping_id}", response_model=ColumnMappingResponse)
async def update_column_mapping(
    mapping_id: UUID,
    update_data: ColumnMappingCreate,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Update a specific column mapping.
    
    Args:
        mapping_id: Mapping ID
        update_data: Updated mapping data
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        ColumnMappingResponse: Updated mapping
    """
    try:
        mapping_service = ColumnMappingService(db)
        
        updated_mapping = await mapping_service.update_mapping(
            mapping_id=mapping_id,
            user_id=current_user.user_id,
            update_data=update_data
        )
        
        logger.info(
            "Updated column mapping",
            mapping_id=str(mapping_id),
            user_id=current_user.user_id
        )
        
        return updated_mapping
        
    except ResourceNotFoundError as e:
        logger.warning(
            "Mapping not found for update",
            mapping_id=str(mapping_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except (SessionStateError, ValidationError) as e:
        logger.warning(
            "Invalid mapping update request",
            mapping_id=str(mapping_id),
            error=str(e)
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(
            "Failed to update column mapping",
            error=str(e),
            mapping_id=str(mapping_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update column mapping"
        )


@router.delete("/mappings/{mapping_id}")
async def delete_column_mapping(
    mapping_id: UUID,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Delete a column mapping.
    
    Args:
        mapping_id: Mapping ID
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        Success message
    """
    try:
        mapping_service = ColumnMappingService(db)
        
        success = await mapping_service.delete_mapping(
            mapping_id=mapping_id,
            user_id=current_user.user_id
        )
        
        logger.info(
            "Deleted column mapping",
            mapping_id=str(mapping_id),
            user_id=current_user.user_id,
            success=success
        )
        
        return {
            "message": "Column mapping deleted successfully",
            "mapping_id": str(mapping_id),
            "deleted": success
        }
        
    except ResourceNotFoundError as e:
        logger.warning(
            "Mapping not found for deletion",
            mapping_id=str(mapping_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except SessionStateError as e:
        logger.warning(
            "Cannot delete mapping in current session state",
            mapping_id=str(mapping_id),
            error=str(e)
        )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e)
        )
    except Exception as e:
        logger.error(
            "Failed to delete column mapping",
            error=str(e),
            mapping_id=str(mapping_id),
            user_id=current_user.user_id
        )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete column mapping"
        )