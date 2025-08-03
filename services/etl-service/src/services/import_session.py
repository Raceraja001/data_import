"""
Import Session Management Service
This module manages ETL import sessions, tracking progress,
storing metadata, and handling session lifecycle.
"""
import uuid
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional, Union
from enum import Enum
import json
import structlog

from src.core.exceptions import SessionNotFoundError, SessionStateError
from src.services.data_transformer import TransformationRule, ValidationResult
from src.services.column_mapper import ColumnMapping

logger = structlog.get_logger(__name__)


class SessionStatus(str, Enum):
    """Import session status values."""
    CREATED = "created"
    UPLOADING = "uploading"
    UPLOADED = "uploaded"
    ANALYZING = "analyzing"
    MAPPING = "mapping"
    TRANSFORMING = "transforming"
    VALIDATING = "validating"
    IMPORTING = "importing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class ImportSession:
    """
    Represents an ETL import session with all associated metadata.
    """
    
    def __init__(
        self,
        session_id: str = None,
        user_id: str = None,
        organization_id: str = None
    ):
        self.session_id = session_id or str(uuid.uuid4())
        self.user_id = user_id
        self.organization_id = organization_id
        self.status = SessionStatus.CREATED
        self.created_at = datetime.utcnow()
        self.updated_at = datetime.utcnow()
        self.completed_at: Optional[datetime] = None
        
        # File information
        self.file_name: Optional[str] = None
        self.file_path: Optional[str] = None
        self.file_size: Optional[int] = None
        self.content_type: Optional[str] = None
        
        # Processing information
        self.sheet_name: Optional[str] = None
        self.total_rows: int = 0
        self.total_columns: int = 0
        self.processed_rows: int = 0
        self.valid_rows: int = 0
        self.invalid_rows: int = 0
        
        # Configuration
        self.column_mappings: List[ColumnMapping] = []
        self.transformation_rules: List[TransformationRule] = []
        self.target_table: Optional[str] = None
        self.import_mode: str = "insert"  # insert, update, upsert
        
        # Results
        self.validation_result: Optional[ValidationResult] = None
        self.error_message: Optional[str] = None
        self.progress_percentage: float = 0.0
        self.current_stage: str = "created"
        
        # Metadata
        self.metadata: Dict[str, Any] = {}
        self.tags: List[str] = []
        self.description: Optional[str] = None

    def update_status(self, status: SessionStatus, message: Optional[str] = None):
        """Update session status and timestamp."""
        self.status = status
        self.updated_at = datetime.utcnow()
        self.current_stage = status.value
        
        if status in [SessionStatus.COMPLETED, SessionStatus.FAILED, SessionStatus.CANCELLED]:
            self.completed_at = datetime.utcnow()
            
        if message:
            self.error_message = message
            
        logger.info(
            "Session status updated",
            session_id=self.session_id,
            status=status.value,
            message=message
        )

    def update_progress(self, percentage: float, stage: str, message: Optional[str] = None):
        """Update session progress."""
        self.progress_percentage = min(100.0, max(0.0, percentage))
        self.current_stage = stage
        self.updated_at = datetime.utcnow()
        
        if message:
            self.metadata["last_progress_message"] = message
            
        logger.debug(
            "Session progress updated",
            session_id=self.session_id,
            progress=self.progress_percentage,
            stage=stage
        )

    def add_file_info(
        self,
        file_name: str,
        file_path: str,
        file_size: int,
        content_type: str = None
    ):
        """Add file information to session."""
        self.file_name = file_name
        self.file_path = file_path
        self.file_size = file_size
        self.content_type = content_type
        self.updated_at = datetime.utcnow()

    def add_processing_info(
        self,
        sheet_name: str,
        total_rows: int,
        total_columns: int
    ):
        """Add processing information to session."""
        self.sheet_name = sheet_name
        self.total_rows = total_rows
        self.total_columns = total_columns
        self.updated_at = datetime.utcnow()

    def set_column_mappings(self, mappings: List[ColumnMapping]):
        """Set column mappings for the session."""
        self.column_mappings = mappings
        self.updated_at = datetime.utcnow()

    def set_transformation_rules(self, rules: List[TransformationRule]):
        """Set transformation rules for the session."""
        self.transformation_rules = rules
        self.updated_at = datetime.utcnow()

    def set_validation_result(self, result: ValidationResult):
        """Set validation result for the session."""
        self.validation_result = result
        self.valid_rows = result.valid_rows
        self.invalid_rows = result.invalid_rows
        self.updated_at = datetime.utcnow()

    def is_active(self) -> bool:
        """Check if session is in an active state."""
        active_statuses = [
            SessionStatus.CREATED,
            SessionStatus.UPLOADING,
            SessionStatus.UPLOADED,
            SessionStatus.ANALYZING,
            SessionStatus.MAPPING,
            SessionStatus.TRANSFORMING,
            SessionStatus.VALIDATING,
            SessionStatus.IMPORTING
        ]
        return self.status in active_statuses

    def is_completed(self) -> bool:
        """Check if session is completed (successfully or with failure)."""
        return self.status in [
            SessionStatus.COMPLETED,
            SessionStatus.FAILED,
            SessionStatus.CANCELLED
        ]

    def get_duration(self) -> Optional[timedelta]:
        """Get session duration."""
        if self.completed_at:
            return self.completed_at - self.created_at
        else:
            return datetime.utcnow() - self.created_at

    def to_dict(self) -> Dict[str, Any]:
        """Convert session to dictionary representation."""
        return {
            "session_id": self.session_id,
            "user_id": self.user_id,
            "organization_id": self.organization_id,
            "status": self.status.value,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "file_name": self.file_name,
            "file_path": self.file_path,
            "file_size": self.file_size,
            "content_type": self.content_type,
            "sheet_name": self.sheet_name,
            "total_rows": self.total_rows,
            "total_columns": self.total_columns,
            "processed_rows": self.processed_rows,
            "valid_rows": self.valid_rows,
            "invalid_rows": self.invalid_rows,
            "column_mappings": [mapping.to_dict() for mapping in self.column_mappings],
            "transformation_rules": [rule.to_dict() for rule in self.transformation_rules],
            "target_table": self.target_table,
            "import_mode": self.import_mode,
            "validation_result": self.validation_result.to_dict() if self.validation_result else None,
            "error_message": self.error_message,
            "progress_percentage": self.progress_percentage,
            "current_stage": self.current_stage,
            "metadata": self.metadata,
            "tags": self.tags,
            "description": self.description,
            "duration_seconds": self.get_duration().total_seconds() if self.get_duration() else None
        }


class ImportSessionService:
    """
    Service for managing import sessions.
    Provides methods for creating, updating, and querying import sessions
    with in-memory storage (would be replaced with database in production).
    """
    
    def __init__(self):
        """Initialize the import session service."""
        # In-memory storage (replace with database in production)
        self._sessions: Dict[str, ImportSession] = {}
        self._user_sessions: Dict[str, List[str]] = {}  # user_id -> [session_ids]

    def create_session(
        self,
        user_id: str,
        organization_id: str = None,
        description: str = None,
        tags: List[str] = None
    ) -> ImportSession:
        """
        Create a new import session.
        
        Args:
            user_id: ID of the user creating the session
            organization_id: ID of the user's organization
            description: Optional session description
            tags: Optional session tags
            
        Returns:
            ImportSession: Created session
        """
        session = ImportSession(
            user_id=user_id,
            organization_id=organization_id
        )
        
        if description:
            session.description = description
        if tags:
            session.tags = tags
            
        # Store session
        self._sessions[session.session_id] = session
        
        # Update user sessions index
        if user_id not in self._user_sessions:
            self._user_sessions[user_id] = []
        self._user_sessions[user_id].append(session.session_id)
        
        logger.info(
            "Import session created",
            session_id=session.session_id,
            user_id=user_id,
            organization_id=organization_id
        )
        
        return session

    def get_session(self, session_id: str) -> ImportSession:
        """
        Get session by ID.
        
        Args:
            session_id: Session ID
            
        Returns:
            ImportSession: Session object
            
        Raises:
            SessionNotFoundError: If session not found
        """
        if session_id not in self._sessions:
            raise SessionNotFoundError(session_id=session_id)
        return self._sessions[session_id]

    def update_session(self, session: ImportSession) -> ImportSession:
        """
        Update an existing session.
        
        Args:
            session: Session to update
            
        Returns:
            ImportSession: Updated session
        """
        session.updated_at = datetime.utcnow()
        self._sessions[session.session_id] = session
        
        logger.debug(
            "Session updated",
            session_id=session.session_id,
            status=session.status.value
        )
        
        return session

    def delete_session(self, session_id: str, user_id: str = None) -> bool:
        """
        Delete a session.
        
        Args:
            session_id: Session ID to delete
            user_id: Optional user ID for authorization
            
        Returns:
            bool: True if deleted successfully
            
        Raises:
            SessionNotFoundError: If session not found
        """
        if session_id not in self._sessions:
            raise SessionNotFoundError(session_id=session_id)
            
        session = self._sessions[session_id]
        
        # Check authorization
        if user_id and session.user_id != user_id:
            raise SessionStateError(
                session_id=session_id,
                message="Not authorized to delete this session"
            )
            
        # Remove from storage
        del self._sessions[session_id]
        
        # Update user sessions index
        if session.user_id in self._user_sessions:
            self._user_sessions[session.user_id] = [
                sid for sid in self._user_sessions[session.user_id]
                if sid != session_id
            ]
            
        logger.info(
            "Session deleted",
            session_id=session_id,
            user_id=session.user_id
        )
        
        return True

    def list_user_sessions(
        self,
        user_id: str,
        status_filter: List[SessionStatus] = None,
        limit: int = 100,
        offset: int = 0
    ) -> List[ImportSession]:
        """
        List sessions for a user.
        
        Args:
            user_id: User ID
            status_filter: Optional status filter
            limit: Maximum number of sessions to return
            offset: Number of sessions to skip
            
        Returns:
            List of import sessions
        """
        if user_id not in self._user_sessions:
            return []
            
        session_ids = self._user_sessions[user_id]
        sessions = [self._sessions[sid] for sid in session_ids if sid in self._sessions]
        
        # Apply status filter
        if status_filter:
            sessions = [s for s in sessions if s.status in status_filter]
            
        # Sort by creation date (newest first)
        sessions.sort(key=lambda s: s.created_at, reverse=True)
        
        # Apply pagination
        return sessions[offset:offset + limit]

    def get_session_statistics(self, user_id: str = None) -> Dict[str, Any]:
        """
        Get session statistics.
        
        Args:
            user_id: Optional user ID to filter by
            
        Returns:
            Dict containing session statistics
        """
        if user_id:
            sessions = self.list_user_sessions(user_id)
        else:
            sessions = list(self._sessions.values())
            
        total_sessions = len(sessions)
        
        # Count by status
        status_counts = {}
        for status in SessionStatus:
            status_counts[status.value] = len([s for s in sessions if s.status == status])
            
        # Calculate success rate
        completed = status_counts.get(SessionStatus.COMPLETED.value, 0)
        failed = status_counts.get(SessionStatus.FAILED.value, 0)
        total_finished = completed + failed
        success_rate = (completed / total_finished * 100) if total_finished > 0 else 0
        
        # Calculate average duration for completed sessions
        completed_sessions = [s for s in sessions if s.status == SessionStatus.COMPLETED]
        avg_duration = None
        if completed_sessions:
            durations = [s.get_duration().total_seconds() for s in completed_sessions if s.get_duration()]
            avg_duration = sum(durations) / len(durations) if durations else None

        # Calculate total data processed
        total_rows_processed = sum(s.processed_rows for s in sessions)
        total_files_processed = len([s for s in sessions if s.file_name])

        return {
            "total_sessions": total_sessions,
            "status_counts": status_counts,
            "success_rate": round(success_rate, 2),
            "average_duration_seconds": round(avg_duration, 2) if avg_duration else None,
            "total_rows_processed": total_rows_processed,
            "total_files_processed": total_files_processed,
            "active_sessions": len([s for s in sessions if s.is_active()]),
            "completed_sessions": len([s for s in sessions if s.is_completed()])
        }

    def cleanup_expired_sessions(self, max_age_hours: int = 24) -> int:
        """
        Clean up expired sessions.
        
        Args:
            max_age_hours: Maximum age in hours for inactive sessions
            
        Returns:
            int: Number of sessions cleaned up
        """
        cutoff_time = datetime.utcnow() - timedelta(hours=max_age_hours)
        expired_sessions = []

        for session_id, session in self._sessions.items():
            # Only clean up inactive sessions that are old
            if (not session.is_active() and 
                session.updated_at < cutoff_time):
                expired_sessions.append(session_id)

        # Remove expired sessions
        for session_id in expired_sessions:
            session = self._sessions[session_id]
            del self._sessions[session_id]
            
            # Update user sessions index
            if session.user_id in self._user_sessions:
                self._user_sessions[session.user_id] = [
                    sid for sid in self._user_sessions[session.user_id]
                    if sid != session_id
                ]

        logger.info(
            "Expired sessions cleaned up",
            cleaned_sessions=len(expired_sessions),
            max_age_hours=max_age_hours
        )

        return len(expired_sessions)

    def get_active_sessions_count(self) -> int:
        """Get count of currently active sessions."""
        return len([s for s in self._sessions.values() if s.is_active()])

    def get_session_by_file_path(self, file_path: str) -> Optional[ImportSession]:
        """
        Find session by file path.
        
        Args:
            file_path: File path to search for
            
        Returns:
            Optional[ImportSession]: Session if found
        """
        for session in self._sessions.values():
            if session.file_path == file_path:
                return session
        return None

    def cancel_session(self, session_id: str, user_id: str = None) -> ImportSession:
        """
        Cancel an active session.
        
        Args:
            session_id: Session ID to cancel
            user_id: Optional user ID for authorization
            
        Returns:
            ImportSession: Cancelled session
            
        Raises:
            SessionNotFoundError: If session not found
            SessionStateError: If session cannot be cancelled
        """
        session = self.get_session(session_id)
        
        # Check authorization
        if user_id and session.user_id != user_id:
            raise SessionStateError(
                session_id=session_id,
                message="Not authorized to cancel this session"
            )

        # Check if session can be cancelled
        if not session.is_active():
            raise SessionStateError(
                session_id=session_id,
                message=f"Cannot cancel session in {session.status.value} status"
            )

        # Cancel the session
        session.update_status(SessionStatus.CANCELLED, "Session cancelled by user")
        self.update_session(session)

        logger.info(
            "Session cancelled",
            session_id=session_id,
            user_id=session.user_id
        )

        return session


# Global import session service instance
import_session_service = ImportSessionService()len(
durations) if durations else None

        # Calculate total data processed
        total_rows_processed = sum(s.processed_rows for s in sessions)
        total_files_processed = len([s for s in sessions if s.file_name])

        return {
            "total_sessions": total_sessions,
            "status_counts": status_counts,
            "success_rate": round(success_rate, 2),
            "average_duration_seconds": round(avg_duration, 2) if avg_duration else None,
            "total_rows_processed": total_rows_processed,
            "total_files_processed": total_files_processed,
            "active_sessions": len([s for s in sessions if s.is_active()]),
            "completed_sessions": len([s for s in sessions if s.is_completed()])
        }

    def cleanup_expired_sessions(self, max_age_hours: int = 24) -> int:
        """
        Clean up expired sessions.
        Args:
            max_age_hours: Maximum age in hours for sessions to keep
        Returns:
            int: Number of sessions cleaned up
        """
        cutoff_time = datetime.utcnow() - timedelta(hours=max_age_hours)
        expired_sessions = []

        for session_id, session in self._sessions.items():
            # Only clean up completed sessions that are old
            if (session.is_completed() and 
                session.completed_at and 
                session.completed_at < cutoff_time):
                expired_sessions.append(session_id)

        # Remove expired sessions
        for session_id in expired_sessions:
            session = self._sessions[session_id]
            del self._sessions[session_id]
            
            # Update user sessions index
            if session.user_id in self._user_sessions:
                self._user_sessions[session.user_id] = [
                    sid for sid in self._user_sessions[session.user_id]
                    if sid != session_id
                ]

        logger.info(
            "Expired sessions cleaned up",
            cleaned_sessions=len(expired_sessions),
            cutoff_time=cutoff_time.isoformat()
        )

        return len(expired_sessions)

    def get_active_sessions_count(self) -> int:
        """Get count of active sessions."""
        return len([s for s in self._sessions.values() if s.is_active()])

    def get_user_active_sessions(self, user_id: str) -> List[ImportSession]:
        """
        Get active sessions for a user.
        Args:
            user_id: User ID
        Returns:
            List of active import sessions
        """
        user_sessions = self.list_user_sessions(user_id)
        return [s for s in user_sessions if s.is_active()]

    def cancel_session(self, session_id: str, user_id: str = None) -> ImportSession:
        """
        Cancel an active session.
        Args:
            session_id: Session ID to cancel
            user_id: Optional user ID for authorization
        Returns:
            ImportSession: Cancelled session
        Raises:
            SessionNotFoundError: If session not found
            SessionStateError: If session cannot be cancelled
        """
        session = self.get_session(session_id)
        
        # Check authorization
        if user_id and session.user_id != user_id:
            raise SessionStateError(
                session_id=session_id,
                message="Not authorized to cancel this session"
            )

        # Check if session can be cancelled
        if not session.is_active():
            raise SessionStateError(
                session_id=session_id,
                message=f"Cannot cancel session in {session.status.value} status"
            )

        # Cancel the session
        session.update_status(SessionStatus.CANCELLED, "Session cancelled by user")
        self.update_session(session)

        logger.info(
            "Session cancelled",
            session_id=session_id,
            user_id=session.user_id
        )

        return session

# Global import session service instance
import_session_service = ImportSessionService()