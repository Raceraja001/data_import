"""
Progress Tracker Service
This module provides progress tracking capabilities for ETL operations
with real-time WebSocket notifications.
"""
import asyncio
from datetime import datetime
from typing import Dict, List, Optional, Any
from dataclasses import dataclass, field
from enum import Enum
import structlog
from src.services.websocket_service import websocket_service, MessageType
from src.services.import_session import import_session_service, SessionStatus

logger = structlog.get_logger(__name__)

class ProgressStage(str, Enum):
    """Progress tracking stages."""
    INITIALIZING = "initializing"
    UPLOADING = "uploading"
    ANALYZING = "analyzing"
    MAPPING = "mapping"
    VALIDATING = "validating"
    TRANSFORMING = "transforming"
    IMPORTING = "importing"
    FINALIZING = "finalizing"
    COMPLETED = "completed"
    FAILED = "failed"

@dataclass
class ProgressUpdate:
    """
    Represents a progress update for an ETL operation.
    """
    session_id: str
    stage: ProgressStage
    percentage: float
    message: str
    timestamp: datetime = field(default_factory=datetime.utcnow)
    processed_rows: Optional[int] = None
    total_rows: Optional[int] = None
    errors_count: int = 0
    warnings_count: int = 0
    current_batch: Optional[int] = None
    total_batches: Optional[int] = None
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        """Convert progress update to dictionary."""
        return {
            "session_id": self.session_id,
            "stage": self.stage.value,
            "percentage": round(self.percentage, 2),
            "message": self.message,
            "timestamp": self.timestamp.isoformat(),
            "processed_rows": self.processed_rows,
            "total_rows": self.total_rows,
            "errors_count": self.errors_count,
            "warnings_count": self.warnings_count,
            "current_batch": self.current_batch,
            "total_batches": self.total_batches,
            "metadata": self.metadata
        }

@dataclass
class ErrorUpdate:
    """
    Represents an error update for an ETL operation.
    """
    session_id: str
    error_type: str
    error_message: str
    timestamp: datetime = field(default_factory=datetime.utcnow)
    row_index: Optional[int] = None
    column_name: Optional[str] = None
    severity: str = "error"  # error, warning, info
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        """Convert error update to dictionary."""
        return {
            "session_id": self.session_id,
            "error_type": self.error_type,
            "error_message": self.error_message,
            "timestamp": self.timestamp.isoformat(),
            "row_index": self.row_index,
            "column_name": self.column_name,
            "severity": self.severity,
            "metadata": self.metadata
        }

class ProgressTracker:
    """
    Tracks progress for a specific ETL session.
    """
    
    def __init__(self, session_id: str):
        self.session_id = session_id
        self.current_stage = ProgressStage.INITIALIZING
        self.current_percentage = 0.0
        self.total_rows = 0
        self.processed_rows = 0
        self.errors_count = 0
        self.warnings_count = 0
        self.current_batch = 0
        self.total_batches = 0
        self.started_at = datetime.utcnow()
        self.last_update = datetime.utcnow()
        self.stage_history: List[ProgressUpdate] = []
        self.error_history: List[ErrorUpdate] = []
        self.is_active = True

    async def update_progress(
        self,
        stage: ProgressStage,
        percentage: float,
        message: str,
        processed_rows: Optional[int] = None,
        total_rows: Optional[int] = None,
        current_batch: Optional[int] = None,
        total_batches: Optional[int] = None,
        metadata: Dict[str, Any] = None
    ):
        """
        Update progress and broadcast to WebSocket clients.
        
        Args:
            stage: Current processing stage
            percentage: Progress percentage (0-100)
            message: Progress message
            processed_rows: Number of processed rows
            total_rows: Total number of rows
            current_batch: Current batch number
            total_batches: Total number of batches
            metadata: Additional metadata
        """
        if not self.is_active:
            return

        # Update internal state
        self.current_stage = stage
        self.current_percentage = min(100.0, max(0.0, percentage))
        self.last_update = datetime.utcnow()
        
        if processed_rows is not None:
            self.processed_rows = processed_rows
        if total_rows is not None:
            self.total_rows = total_rows
        if current_batch is not None:
            self.current_batch = current_batch
        if total_batches is not None:
            self.total_batches = total_batches

        # Create progress update
        progress_update = ProgressUpdate(
            session_id=self.session_id,
            stage=stage,
            percentage=self.current_percentage,
            message=message,
            processed_rows=self.processed_rows,
            total_rows=self.total_rows,
            errors_count=self.errors_count,
            warnings_count=self.warnings_count,
            current_batch=self.current_batch,
            total_batches=self.total_batches,
            metadata=metadata or {}
        )

        # Store in history
        self.stage_history.append(progress_update)

        # Update session in database
        try:
            session = import_session_service.get_session(self.session_id)
            session.update_progress(
                percentage=self.current_percentage,
                stage=stage.value,
                message=message
            )
            session.processed_rows = self.processed_rows
            import_session_service.update_session(session)
        except Exception as e:
            logger.error(
                "Failed to update session progress",
                session_id=self.session_id,
                error=str(e)
            )

        # Broadcast progress update via WebSocket
        try:
            await websocket_service.send_progress_update(
                session_id=self.session_id,
                progress_percentage=self.current_percentage,
                stage=stage.value,
                message=message,
                processed_rows=self.processed_rows,
                total_rows=self.total_rows
            )
        except Exception as e:
            logger.error(
                "Failed to broadcast progress update",
                session_id=self.session_id,
                error=str(e)
            )

        logger.debug(
            "Progress updated",
            session_id=self.session_id,
            stage=stage.value,
            percentage=self.current_percentage,
            message=message
        )

    async def report_error(
        self,
        error_type: str,
        error_message: str,
        row_index: Optional[int] = None,
        column_name: Optional[str] = None,
        severity: str = "error",
        metadata: Dict[str, Any] = None
    ):
        """
        Report an error and broadcast to WebSocket clients.
        
        Args:
            error_type: Type of error
            error_message: Error message
            row_index: Row index where error occurred
            column_name: Column name where error occurred
            severity: Error severity (error, warning, info)
            metadata: Additional metadata
        """
        if not self.is_active:
            return

        # Update error counts
        if severity == "error":
            self.errors_count += 1
        elif severity == "warning":
            self.warnings_count += 1

        # Create error update
        error_update = ErrorUpdate(
            session_id=self.session_id,
            error_type=error_type,
            error_message=error_message,
            row_index=row_index,
            column_name=column_name,
            severity=severity,
            metadata=metadata or {}
        )

        # Store in history
        self.error_history.append(error_update)

        # Broadcast error notification via WebSocket
        try:
            await websocket_service.send_error_notification(
                session_id=self.session_id,
                error_message=error_message,
                error_type=error_type,
                row_index=row_index,
                column_name=column_name
            )
        except Exception as e:
            logger.error(
                "Failed to broadcast error notification",
                session_id=self.session_id,
                error=str(e)
            )

        logger.warning(
            "Error reported",
            session_id=self.session_id,
            error_type=error_type,
            error_message=error_message,
            severity=severity
        )

    async def complete_successfully(self, summary: Dict[str, Any] = None):
        """
        Mark progress as completed successfully.
        
        Args:
            summary: Optional completion summary
        """
        if not self.is_active:
            return

        await self.update_progress(
            stage=ProgressStage.COMPLETED,
            percentage=100.0,
            message="Import completed successfully",
            metadata=summary or {}
        )

        # Update session status
        try:
            session = import_session_service.get_session(self.session_id)
            session.update_status(SessionStatus.COMPLETED)
            session.valid_rows = self.processed_rows - self.errors_count
            session.invalid_rows = self.errors_count
            import_session_service.update_session(session)
        except Exception as e:
            logger.error(
                "Failed to update session status",
                session_id=self.session_id,
                error=str(e)
            )

        # Send completion notification
        duration = (datetime.utcnow() - self.started_at).total_seconds()
        try:
            await websocket_service.send_completion_notification(
                session_id=self.session_id,
                success=True,
                total_rows=self.total_rows,
                valid_rows=self.processed_rows - self.errors_count,
                invalid_rows=self.errors_count,
                duration_seconds=duration,
                summary=summary or {}
            )
        except Exception as e:
            logger.error(
                "Failed to send completion notification",
                session_id=self.session_id,
                error=str(e)
            )

        self.is_active = False
        logger.info(
            "Progress completed successfully",
            session_id=self.session_id,
            duration_seconds=duration,
            total_rows=self.total_rows,
            errors=self.errors_count
        )

    async def complete_with_failure(self, error_message: str):
        """
        Mark progress as failed.
        
        Args:
            error_message: Failure reason
        """
        if not self.is_active:
            return

        await self.update_progress(
            stage=ProgressStage.FAILED,
            percentage=self.current_percentage,
            message=f"Import failed: {error_message}"
        )

        # Update session status
        try:
            session = import_session_service.get_session(self.session_id)
            session.update_status(SessionStatus.FAILED, error_message)
            import_session_service.update_session(session)
        except Exception as e:
            logger.error(
                "Failed to update session status",
                session_id=self.session_id,
                error=str(e)
            )

        # Send completion notification
        duration = (datetime.utcnow() - self.started_at).total_seconds()
        try:
            await websocket_service.send_completion_notification(
                session_id=self.session_id,
                success=False,
                total_rows=self.total_rows,
                valid_rows=self.processed_rows - self.errors_count,
                invalid_rows=self.errors_count,
                duration_seconds=duration,
                summary={"error": error_message}
            )
        except Exception as e:
            logger.error(
                "Failed to send completion notification",
                session_id=self.session_id,
                error=str(e)
            )

        self.is_active = False
        logger.error(
            "Progress completed with failure",
            session_id=self.session_id,
            error_message=error_message
        )

    def get_summary(self) -> Dict[str, Any]:
        """Get progress summary."""
        duration = (datetime.utcnow() - self.started_at).total_seconds()
        
        return {
            "session_id": self.session_id,
            "current_stage": self.current_stage.value,
            "current_percentage": self.current_percentage,
            "total_rows": self.total_rows,
            "processed_rows": self.processed_rows,
            "errors_count": self.errors_count,
            "warnings_count": self.warnings_count,
            "current_batch": self.current_batch,
            "total_batches": self.total_batches,
            "duration_seconds": duration,
            "is_active": self.is_active,
            "started_at": self.started_at.isoformat(),
            "last_update": self.last_update.isoformat()
        }

class ProgressTrackerService:
    """
    Service for managing progress trackers across multiple sessions.
    """

    def __init__(self):
        """Initialize the progress tracker service."""
        self.trackers: Dict[str, ProgressTracker] = {}

    def create_tracker(self, session_id: str) -> ProgressTracker:
        """
        Create a new progress tracker for a session.
        
        Args:
            session_id: Session ID
            
        Returns:
            ProgressTracker: Created tracker
        """
        if session_id in self.trackers:
            # Return existing tracker if already exists
            return self.trackers[session_id]

        tracker = ProgressTracker(session_id)
        self.trackers[session_id] = tracker
        
        logger.info(
            "Progress tracker created",
            session_id=session_id
        )
        
        return tracker

    def get_tracker(self, session_id: str) -> Optional[ProgressTracker]:
        """
        Get progress tracker for a session.
        
        Args:
            session_id: Session ID
            
        Returns:
            Optional[ProgressTracker]: Tracker if exists
        """
        return self.trackers.get(session_id)

    def remove_tracker(self, session_id: str) -> bool:
        """
        Remove progress tracker for a session.
        
        Args:
            session_id: Session ID
            
        Returns:
            bool: True if removed, False if not found
        """
        if session_id in self.trackers:
            tracker = self.trackers[session_id]
            tracker.is_active = False
            del self.trackers[session_id]
            
            logger.info(
                "Progress tracker removed",
                session_id=session_id
            )
            return True
        return False

    def get_active_trackers(self) -> List[ProgressTracker]:
        """Get all active progress trackers."""
        return [tracker for tracker in self.trackers.values() if tracker.is_active]

    def cleanup_inactive_trackers(self, max_age_hours: int = 24):
        """
        Clean up inactive trackers.
        
        Args:
            max_age_hours: Maximum age in hours for inactive trackers
        """
        cutoff_time = datetime.utcnow().timestamp() - (max_age_hours * 3600)
        inactive_sessions = []
        
        for session_id, tracker in self.trackers.items():
            if (not tracker.is_active or 
                tracker.last_update.timestamp() < cutoff_time):
                inactive_sessions.append(session_id)
        
        for session_id in inactive_sessions:
            self.remove_tracker(session_id)
        
        logger.info(
            "Inactive progress trackers cleaned up",
            cleaned_trackers=len(inactive_sessions)
        )

    def get_service_stats(self) -> Dict[str, Any]:
        """Get service statistics."""
        active_trackers = self.get_active_trackers()
        
        return {
            "total_trackers": len(self.trackers),
            "active_trackers": len(active_trackers),
            "inactive_trackers": len(self.trackers) - len(active_trackers)
        }

# Global progress tracker service instance
progress_tracker_service = ProgressTrackerService()