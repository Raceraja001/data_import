"""
WebSocket Service
This module provides real-time communication capabilities
for progress tracking, notifications, and live updates.
"""
import json
import asyncio
from typing import Dict, List, Set, Any, Optional
from datetime import datetime
from enum import Enum
import structlog
from fastapi import WebSocket, WebSocketDisconnect
from src.core.exceptions import WebSocketError

logger = structlog.get_logger(__name__)

class MessageType(str, Enum):
    """WebSocket message types."""
    PROGRESS_UPDATE = "progress_update"
    ERROR_NOTIFICATION = "error_notification"
    STATUS_CHANGE = "status_change"
    COMPLETION_NOTIFICATION = "completion_notification"
    VALIDATION_ERROR = "validation_error"
    BATCH_PROGRESS = "batch_progress"
    CONNECTION_ACK = "connection_ack"
    HEARTBEAT = "heartbeat"
    SUBSCRIBE = "subscribe"
    UNSUBSCRIBE = "unsubscribe"

class WebSocketConnection:
    """
    Represents a WebSocket connection with metadata.
    """
    def __init__(self, websocket: WebSocket, user_id: str, session_id: str = None):
        self.websocket = websocket
        self.user_id = user_id
        self.session_id = session_id
        self.connected_at = datetime.utcnow()
        self.last_heartbeat = datetime.utcnow()
        self.subscriptions: Set[str] = set()
        self.is_active = True

    async def send_message(self, message_type: MessageType, data: Dict[str, Any]):
        """Send a message to the WebSocket client."""
        try:
            message = {
                "type": message_type.value,
                "timestamp": datetime.utcnow().isoformat(),
                "data": data
            }
            await self.websocket.send_text(json.dumps(message))
            logger.debug(
                "WebSocket message sent",
                user_id=self.user_id,
                session_id=self.session_id,
                message_type=message_type.value
            )
        except Exception as e:
            logger.error(
                "Failed to send WebSocket message",
                user_id=self.user_id,
                session_id=self.session_id,
                error=str(e)
            )
            self.is_active = False
            raise WebSocketError(f"Failed to send message: {str(e)}")

    def update_heartbeat(self):
        """Update the last heartbeat timestamp."""
        self.last_heartbeat = datetime.utcnow()

    def add_subscription(self, topic: str):
        """Add a subscription topic."""
        self.subscriptions.add(topic)
        logger.debug(
            "WebSocket subscription added",
            user_id=self.user_id,
            topic=topic
        )

    def remove_subscription(self, topic: str):
        """Remove a subscription topic."""
        self.subscriptions.discard(topic)
        logger.debug(
            "WebSocket subscription removed",
            user_id=self.user_id,
            topic=topic
        )

class WebSocketService:
    """
    Service for managing WebSocket connections and real-time communication.
    Provides methods for broadcasting messages, managing subscriptions,
    and handling connection lifecycle.
    """

    def __init__(self):
        """Initialize the WebSocket service."""
        # Active connections by connection ID
        self.connections: Dict[str, WebSocketConnection] = {}
        # User connections mapping
        self.user_connections: Dict[str, Set[str]] = {}
        # Session connections mapping
        self.session_connections: Dict[str, Set[str]] = {}
        # Topic subscriptions mapping
        self.topic_subscriptions: Dict[str, Set[str]] = {}
        # Connection counter for unique IDs
        self._connection_counter = 0

    def _generate_connection_id(self) -> str:
        """Generate a unique connection ID."""
        self._connection_counter += 1
        return f"conn_{self._connection_counter}_{datetime.utcnow().timestamp()}"

    async def connect(
        self, 
        websocket: WebSocket, 
        user_id: str, 
        session_id: str = None
    ) -> str:
        """
        Accept a new WebSocket connection.
        Args:
            websocket: WebSocket instance
            user_id: User ID for the connection
            session_id: Optional session ID
        Returns:
            str: Connection ID
        """
        await websocket.accept()
        
        connection_id = self._generate_connection_id()
        connection = WebSocketConnection(websocket, user_id, session_id)
        
        # Store connection
        self.connections[connection_id] = connection
        
        # Update user connections mapping
        if user_id not in self.user_connections:
            self.user_connections[user_id] = set()
        self.user_connections[user_id].add(connection_id)
        
        # Update session connections mapping if session_id provided
        if session_id:
            if session_id not in self.session_connections:
                self.session_connections[session_id] = set()
            self.session_connections[session_id].add(connection_id)
        
        # Send connection acknowledgment
        await connection.send_message(MessageType.CONNECTION_ACK, {
            "connection_id": connection_id,
            "user_id": user_id,
            "session_id": session_id,
            "connected_at": connection.connected_at.isoformat()
        })
        
        logger.info(
            "WebSocket connection established",
            connection_id=connection_id,
            user_id=user_id,
            session_id=session_id
        )
        
        return connection_id

    async def disconnect(self, connection_id: str):
        """
        Disconnect a WebSocket connection.
        Args:
            connection_id: Connection ID to disconnect
        """
        if connection_id not in self.connections:
            return
        
        connection = self.connections[connection_id]
        
        # Remove from user connections
        if connection.user_id in self.user_connections:
            self.user_connections[connection.user_id].discard(connection_id)
            if not self.user_connections[connection.user_id]:
                del self.user_connections[connection.user_id]
        
        # Remove from session connections
        if connection.session_id and connection.session_id in self.session_connections:
            self.session_connections[connection.session_id].discard(connection_id)
            if not self.session_connections[connection.session_id]:
                del self.session_connections[connection.session_id]
        
        # Remove from topic subscriptions
        for topic in connection.subscriptions:
            if topic in self.topic_subscriptions:
                self.topic_subscriptions[topic].discard(connection_id)
                if not self.topic_subscriptions[topic]:
                    del self.topic_subscriptions[topic]
        
        # Remove connection
        del self.connections[connection_id]
        
        logger.info(
            "WebSocket connection disconnected",
            connection_id=connection_id,
            user_id=connection.user_id,
            session_id=connection.session_id
        )

    async def handle_message(self, connection_id: str, message: str):
        """
        Handle incoming WebSocket message.
        Args:
            connection_id: Connection ID
            message: Raw message string
        """
        if connection_id not in self.connections:
            return
        
        connection = self.connections[connection_id]
        
        try:
            data = json.loads(message)
            message_type = data.get("type")
            payload = data.get("data", {})
            
            if message_type == MessageType.HEARTBEAT.value:
                connection.update_heartbeat()
                await connection.send_message(MessageType.HEARTBEAT, {
                    "timestamp": datetime.utcnow().isoformat()
                })
            
            elif message_type == MessageType.SUBSCRIBE.value:
                topic = payload.get("topic")
                if topic:
                    await self.subscribe_to_topic(connection_id, topic)
            
            elif message_type == MessageType.UNSUBSCRIBE.value:
                topic = payload.get("topic")
                if topic:
                    await self.unsubscribe_from_topic(connection_id, topic)
            
            logger.debug(
                "WebSocket message handled",
                connection_id=connection_id,
                message_type=message_type
            )
            
        except json.JSONDecodeError:
            logger.error(
                "Invalid JSON in WebSocket message",
                connection_id=connection_id,
                message=message
            )
        except Exception as e:
            logger.error(
                "Error handling WebSocket message",
                connection_id=connection_id,
                error=str(e)
            )

    async def subscribe_to_topic(self, connection_id: str, topic: str):
        """
        Subscribe a connection to a topic.
        Args:
            connection_id: Connection ID
            topic: Topic to subscribe to
        """
        if connection_id not in self.connections:
            return
        
        connection = self.connections[connection_id]
        connection.add_subscription(topic)
        
        # Add to topic subscriptions
        if topic not in self.topic_subscriptions:
            self.topic_subscriptions[topic] = set()
        self.topic_subscriptions[topic].add(connection_id)
        
        await connection.send_message(MessageType.SUBSCRIBE, {
            "topic": topic,
            "status": "subscribed"
        })

    async def unsubscribe_from_topic(self, connection_id: str, topic: str):
        """
        Unsubscribe a connection from a topic.
        Args:
            connection_id: Connection ID
            topic: Topic to unsubscribe from
        """
        if connection_id not in self.connections:
            return
        
        connection = self.connections[connection_id]
        connection.remove_subscription(topic)
        
        # Remove from topic subscriptions
        if topic in self.topic_subscriptions:
            self.topic_subscriptions[topic].discard(connection_id)
            if not self.topic_subscriptions[topic]:
                del self.topic_subscriptions[topic]
        
        await connection.send_message(MessageType.UNSUBSCRIBE, {
            "topic": topic,
            "status": "unsubscribed"
        })

    async def broadcast_to_user(
        self, 
        user_id: str, 
        message_type: MessageType, 
        data: Dict[str, Any]
    ):
        """
        Broadcast a message to all connections for a user.
        Args:
            user_id: User ID
            message_type: Type of message
            data: Message data
        """
        if user_id not in self.user_connections:
            return
        
        connection_ids = list(self.user_connections[user_id])
        await self._broadcast_to_connections(connection_ids, message_type, data)
        
        logger.debug(
            "Message broadcast to user",
            user_id=user_id,
            message_type=message_type.value,
            connections=len(connection_ids)
        )

    async def broadcast_to_session(
        self, 
        session_id: str, 
        message_type: MessageType, 
        data: Dict[str, Any]
    ):
        """
        Broadcast a message to all connections for a session.
        Args:
            session_id: Session ID
            message_type: Type of message
            data: Message data
        """
        if session_id not in self.session_connections:
            return
        
        connection_ids = list(self.session_connections[session_id])
        await self._broadcast_to_connections(connection_ids, message_type, data)
        
        logger.debug(
            "Message broadcast to session",
            session_id=session_id,
            message_type=message_type.value,
            connections=len(connection_ids)
        )

    async def broadcast_to_topic(
        self, 
        topic: str, 
        message_type: MessageType, 
        data: Dict[str, Any]
    ):
        """
        Broadcast a message to all connections subscribed to a topic.
        Args:
            topic: Topic name
            message_type: Type of message
            data: Message data
        """
        if topic not in self.topic_subscriptions:
            return
        
        connection_ids = list(self.topic_subscriptions[topic])
        await self._broadcast_to_connections(connection_ids, message_type, data)
        
        logger.debug(
            "Message broadcast to topic",
            topic=topic,
            message_type=message_type.value,
            connections=len(connection_ids)
        )

    async def _broadcast_to_connections(
        self, 
        connection_ids: List[str], 
        message_type: MessageType, 
        data: Dict[str, Any]
    ):
        """
        Broadcast a message to specific connections.
        Args:
            connection_ids: List of connection IDs
            message_type: Type of message
            data: Message data
        """
        tasks = []
        for connection_id in connection_ids:
            if connection_id in self.connections:
                connection = self.connections[connection_id]
                if connection.is_active:
                    task = connection.send_message(message_type, data)
                    tasks.append(task)
        
        if tasks:
            # Send messages concurrently
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            # Handle any exceptions
            for i, result in enumerate(results):
                if isinstance(result, Exception):
                    connection_id = connection_ids[i]
                    logger.error(
                        "Failed to send message to connection",
                        connection_id=connection_id,
                        error=str(result)
                    )
                    # Mark connection as inactive
                    if connection_id in self.connections:
                        self.connections[connection_id].is_active = False

    async def send_progress_update(
        self, 
        session_id: str, 
        progress_percentage: float, 
        stage: str, 
        message: str = None,
        processed_rows: int = None,
        total_rows: int = None
    ):
        """
        Send progress update for a session.
        Args:
            session_id: Session ID
            progress_percentage: Progress percentage (0-100)
            stage: Current processing stage
            message: Optional progress message
            processed_rows: Number of processed rows
            total_rows: Total number of rows
        """
        data = {
            "session_id": session_id,
            "progress_percentage": progress_percentage,
            "stage": stage,
            "message": message,
            "processed_rows": processed_rows,
            "total_rows": total_rows
        }
        
        await self.broadcast_to_session(
            session_id, 
            MessageType.PROGRESS_UPDATE, 
            data
        )

    async def send_error_notification(
        self, 
        session_id: str, 
        error_message: str, 
        error_type: str = "general",
        row_index: int = None,
        column_name: str = None
    ):
        """
        Send error notification for a session.
        Args:
            session_id: Session ID
            error_message: Error message
            error_type: Type of error
            row_index: Optional row index where error occurred
            column_name: Optional column name where error occurred
        """
        data = {
            "session_id": session_id,
            "error_message": error_message,
            "error_type": error_type,
            "row_index": row_index,
            "column_name": column_name
        }
        
        await self.broadcast_to_session(
            session_id, 
            MessageType.ERROR_NOTIFICATION, 
            data
        )

    async def send_status_change(
        self, 
        session_id: str, 
        old_status: str, 
        new_status: str,
        message: str = None
    ):
        """
        Send status change notification for a session.
        Args:
            session_id: Session ID
            old_status: Previous status
            new_status: New status
            message: Optional status change message
        """
        data = {
            "session_id": session_id,
            "old_status": old_status,
            "new_status": new_status,
            "message": message
        }
        
        await self.broadcast_to_session(
            session_id, 
            MessageType.STATUS_CHANGE, 
            data
        )

    async def send_completion_notification(
        self, 
        session_id: str, 
        success: bool, 
        total_rows: int,
        valid_rows: int,
        invalid_rows: int,
        duration_seconds: float = None,
        summary: Dict[str, Any] = None
    ):
        """
        Send completion notification for a session.
        Args:
            session_id: Session ID
            success: Whether the import was successful
            total_rows: Total number of rows processed
            valid_rows: Number of valid rows
            invalid_rows: Number of invalid rows
            duration_seconds: Processing duration in seconds
            summary: Optional summary data
        """
        data = {
            "session_id": session_id,
            "success": success,
            "total_rows": total_rows,
            "valid_rows": valid_rows,
            "invalid_rows": invalid_rows,
            "duration_seconds": duration_seconds,
            "summary": summary or {}
        }
        
        await self.broadcast_to_session(
            session_id, 
            MessageType.COMPLETION_NOTIFICATION, 
            data
        )

    async def cleanup_inactive_connections(self, timeout_minutes: int = 30):
        """
        Clean up inactive connections.
        Args:
            timeout_minutes: Timeout in minutes for inactive connections
        """
        cutoff_time = datetime.utcnow().timestamp() - (timeout_minutes * 60)
        inactive_connections = []
        
        for connection_id, connection in self.connections.items():
            if (not connection.is_active or 
                connection.last_heartbeat.timestamp() < cutoff_time):
                inactive_connections.append(connection_id)
        
        for connection_id in inactive_connections:
            await self.disconnect(connection_id)
        
        logger.info(
            "Inactive WebSocket connections cleaned up",
            cleaned_connections=len(inactive_connections)
        )

    def get_connection_stats(self) -> Dict[str, Any]:
        """
        Get WebSocket connection statistics.
        Returns:
            Dict containing connection statistics
        """
        active_connections = len([c for c in self.connections.values() if c.is_active])
        
        return {
            "total_connections": len(self.connections),
            "active_connections": active_connections,
            "inactive_connections": len(self.connections) - active_connections,
            "unique_users": len(self.user_connections),
            "active_sessions": len(self.session_connections),
            "topic_subscriptions": len(self.topic_subscriptions)
        }

# Global WebSocket service instance
websocket_service = WebSocketService()