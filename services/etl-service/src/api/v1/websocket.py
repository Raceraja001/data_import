"""
WebSocket API Endpoints
This module provides WebSocket endpoints for real-time communication.
"""
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query
from typing import Optional
import structlog
from src.services.websocket_service import websocket_service
from src.middleware.auth import get_current_user_websocket

logger = structlog.get_logger(__name__)

router = APIRouter()

@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str = Query(..., description="JWT authentication token"),
    session_id: Optional[str] = Query(None, description="Optional session ID to track")
):
    """
    WebSocket endpoint for real-time communication.
    
    Args:
        websocket: WebSocket connection
        token: JWT authentication token
        session_id: Optional session ID for session-specific updates
    """
    connection_id = None
    user_id = None
    
    try:
        # Authenticate user
        user_id = await get_current_user_websocket(token)
        
        # Establish WebSocket connection
        connection_id = await websocket_service.connect(
            websocket=websocket,
            user_id=user_id,
            session_id=session_id
        )
        
        logger.info(
            "WebSocket connection established",
            connection_id=connection_id,
            user_id=user_id,
            session_id=session_id
        )
        
        # Handle incoming messages
        while True:
            try:
                # Receive message from client
                message = await websocket.receive_text()
                
                # Handle the message
                await websocket_service.handle_message(connection_id, message)
                
            except WebSocketDisconnect:
                logger.info(
                    "WebSocket client disconnected",
                    connection_id=connection_id,
                    user_id=user_id
                )
                break
            except Exception as e:
                logger.error(
                    "Error handling WebSocket message",
                    connection_id=connection_id,
                    user_id=user_id,
                    error=str(e)
                )
                # Continue listening for messages
                continue
                
    except Exception as e:
        logger.error(
            "WebSocket connection error",
            user_id=user_id,
            session_id=session_id,
            error=str(e)
        )
        # Close connection on authentication or other errors
        if websocket.client_state.name != "DISCONNECTED":
            await websocket.close(code=1008, reason="Authentication failed")
    
    finally:
        # Clean up connection
        if connection_id:
            await websocket_service.disconnect(connection_id)

@router.websocket("/ws/session/{session_id}")
async def session_websocket_endpoint(
    websocket: WebSocket,
    session_id: str,
    token: str = Query(..., description="JWT authentication token")
):
    """
    WebSocket endpoint for session-specific real-time communication.
    
    Args:
        websocket: WebSocket connection
        session_id: Session ID to track
        token: JWT authentication token
    """
    connection_id = None
    user_id = None
    
    try:
        # Authenticate user
        user_id = await get_current_user_websocket(token)
        
        # Establish WebSocket connection
        connection_id = await websocket_service.connect(
            websocket=websocket,
            user_id=user_id,
            session_id=session_id
        )
        
        # Auto-subscribe to session-specific topics
        await websocket_service.subscribe_to_topic(connection_id, f"session:{session_id}")
        await websocket_service.subscribe_to_topic(connection_id, f"user:{user_id}")
        
        logger.info(
            "Session WebSocket connection established",
            connection_id=connection_id,
            user_id=user_id,
            session_id=session_id
        )
        
        # Handle incoming messages
        while True:
            try:
                # Receive message from client
                message = await websocket.receive_text()
                
                # Handle the message
                await websocket_service.handle_message(connection_id, message)
                
            except WebSocketDisconnect:
                logger.info(
                    "Session WebSocket client disconnected",
                    connection_id=connection_id,
                    user_id=user_id,
                    session_id=session_id
                )
                break
            except Exception as e:
                logger.error(
                    "Error handling session WebSocket message",
                    connection_id=connection_id,
                    user_id=user_id,
                    session_id=session_id,
                    error=str(e)
                )
                continue
                
    except Exception as e:
        logger.error(
            "Session WebSocket connection error",
            user_id=user_id,
            session_id=session_id,
            error=str(e)
        )
        if websocket.client_state.name != "DISCONNECTED":
            await websocket.close(code=1008, reason="Authentication failed")
    
    finally:
        # Clean up connection
        if connection_id:
            await websocket_service.disconnect(connection_id)