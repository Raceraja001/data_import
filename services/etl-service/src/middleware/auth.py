"""
Authentication Middleware

This middleware handles JWT token validation and user authentication
for protected endpoints in the ETL service.
"""

from typing import Callable, Optional, List
import httpx

from fastapi import Request, Response, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.base import BaseHTTPMiddleware
import structlog

from src.core.config import get_settings


logger = structlog.get_logger(__name__)
security = HTTPBearer(auto_error=False)


class CurrentUser:
    """
    Current user information extracted from JWT token.
    """
    
    def __init__(
        self,
        user_id: str,
        email: str,
        organization_id: Optional[str] = None,
        roles: List[str] = None,
        permissions: List[str] = None
    ):
        self.user_id = user_id
        self.email = email
        self.organization_id = organization_id
        self.roles = roles or []
        self.permissions = permissions or []
    
    def has_permission(self, permission: str) -> bool:
        """Check if user has a specific permission."""
        return permission in self.permissions
    
    def has_role(self, role: str) -> bool:
        """Check if user has a specific role."""
        return role in self.roles
    
    def has_any_permission(self, permissions: List[str]) -> bool:
        """Check if user has any of the specified permissions."""
        return any(perm in self.permissions for perm in permissions)
    
    def has_all_permissions(self, permissions: List[str]) -> bool:
        """Check if user has all of the specified permissions."""
        return all(perm in self.permissions for perm in permissions)
    
    def is_admin(self) -> bool:
        """Check if user has admin role."""
        return self.has_role('admin') or self.has_role('owner')


class AuthMiddleware(BaseHTTPMiddleware):
    """
    Middleware to handle authentication for protected endpoints.
    
    This middleware:
    1. Checks for JWT tokens in Authorization header
    2. Validates token signature and expiration
    3. Extracts user information from token
    4. Sets user context for request processing
    """
    
    def __init__(self, app):
        """
        Initialize authentication middleware.
        
        Args:
            app: FastAPI application instance
        """
        super().__init__(app)
        self.settings = get_settings()
        
        # Public endpoints that don't require authentication
        self.public_endpoints = {
            "/health",
            "/metrics",
            "/docs",
            "/redoc",
            "/openapi.json",
        }
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """
        Process request with authentication handling.
        
        Args:
            request: Incoming HTTP request
            call_next: Next middleware or route handler
            
        Returns:
            Response: HTTP response
        """
        # Skip authentication for public endpoints
        if self._is_public_endpoint(request.url.path):
            return await call_next(request)
        
        # Extract and validate token
        try:
            token = self._extract_token(request)
            if token:
                user_info = await self._validate_token(token)
                if user_info:
                    # Set user information in request state
                    request.state.user = user_info
                    request.state.user_id = user_info.get("user_id")
                    request.state.organization_id = user_info.get("organization_id")
                    
                    logger.info(
                        "Request authenticated",
                        user_id=user_info.get("user_id"),
                        path=request.url.path
                    )
                else:
                    logger.warning("Invalid token provided", path=request.url.path)
                    raise HTTPException(status_code=401, detail="Invalid authentication token")
            else:
                logger.warning("No authentication token provided", path=request.url.path)
                raise HTTPException(status_code=401, detail="Authentication required")
        
        except HTTPException:
            raise
        except Exception as e:
            logger.error("Authentication error", error=str(e), path=request.url.path)
            raise HTTPException(status_code=401, detail="Authentication failed")
        
        return await call_next(request)
    
    def _is_public_endpoint(self, path: str) -> bool:
        """
        Check if endpoint is public (doesn't require authentication).
        
        Args:
            path: Request path
            
        Returns:
            bool: True if endpoint is public
        """
        return path in self.public_endpoints or path.startswith("/docs") or path.startswith("/redoc")
    
    def _extract_token(self, request: Request) -> Optional[str]:
        """
        Extract JWT token from Authorization header.
        
        Args:
            request: HTTP request
            
        Returns:
            Optional[str]: JWT token if present
        """
        authorization = request.headers.get("Authorization")
        if not authorization:
            return None
        
        try:
            scheme, token = authorization.split(" ", 1)
            if scheme.lower() != "bearer":
                return None
            return token
        except ValueError:
            return None
    
    async def _validate_token(self, token: str) -> Optional[dict]:
        """
        Validate JWT token and extract user information.
        
        Args:
            token: JWT token to validate
            
        Returns:
            Optional[dict]: User information if token is valid
        """
        try:
            from jose import jwt, JWTError
            
            # Decode and validate token
            payload = jwt.decode(
                token,
                self.settings.secret_key,
                algorithms=[self.settings.algorithm]
            )
            
            # Extract user information
            user_id = payload.get("sub")
            if not user_id:
                return None
            
            return {
                "user_id": user_id,
                "email": payload.get("email"),
                "organization_id": payload.get("organization_id"),
                "roles": payload.get("roles", []),
                "permissions": payload.get("permissions", []),
            }
            
        except JWTError as e:
            logger.warning("JWT validation failed", error=str(e))
            return None
        except Exception as e:
            logger.error("Token validation error", error=str(e))
            return None


def get_current_user(request: Request) -> dict:
    """
    Get current user information from request state.
    
    Args:
        request: HTTP request
        
    Returns:
        dict: Current user information
        
    Raises:
        HTTPException: If user is not authenticated
    """
    if not hasattr(request.state, "user") or not request.state.user:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    return request.state.user


def get_current_user_id(request: Request) -> str:
    """
    Get current user ID from request state.
    
    Args:
        request: HTTP request
        
    Returns:
        str: Current user ID
        
    Raises:
        HTTPException: If user is not authenticated
    """
    user = get_current_user(request)
    return user["user_id"]


def get_current_organization_id(request: Request) -> Optional[str]:
    """
    Get current organization ID from request state.
    
    Args:
        request: HTTP request
        
    Returns:
        Optional[str]: Current organization ID
    """
    if hasattr(request.state, "organization_id"):
        return request.state.organization_id
    return None


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)
) -> CurrentUser:
    """
    Get current authenticated user from JWT token.
    
    Args:
        credentials: HTTP Bearer token credentials
        
    Returns:
        CurrentUser: Current user information
        
    Raises:
        HTTPException: If authentication fails
    """
    if not credentials:
        raise HTTPException(
            status_code=401,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    try:
        # Validate token with user service
        settings = get_settings()
        
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{settings.user_service_url}/api/v1/users/me",
                headers={"Authorization": f"Bearer {credentials.credentials}"}
            )
            
            if response.status_code == 200:
                user_data = response.json()
                return CurrentUser(
                    user_id=user_data["id"],
                    email=user_data["email"],
                    organization_id=user_data.get("organization", {}).get("id"),
                    roles=user_data.get("roles", []),
                    permissions=user_data.get("permissions", [])
                )
            else:
                raise HTTPException(
                    status_code=401,
                    detail="Invalid authentication token"
                )
                
    except httpx.RequestError:
        logger.error("Failed to validate token with user service")
        raise HTTPException(
            status_code=503,
            detail="Authentication service unavailable"
        )
    except Exception as e:
        logger.error("Authentication error", error=str(e))
        raise HTTPException(
            status_code=401,
            detail="Authentication failed"
        )


def require_permission(permission: str):
    """
    Decorator to require specific permission for endpoint access.
    
    Args:
        permission: Required permission name
        
    Returns:
        Decorator function
    """
    def decorator(func):
        async def wrapper(request: Request, *args, **kwargs):
            user = get_current_user(request)
            user_permissions = user.get("permissions", [])
            
            if permission not in user_permissions:
                raise HTTPException(
                    status_code=403,
                    detail=f"Permission '{permission}' required"
                )
            
            return await func(request, *args, **kwargs)
        
        return wrapper
    return decorator

async def get_current_user_websocket(token: str) -> str:
    """
    Authenticate user for WebSocket connections.
    
    Args:
        token: JWT token string
        
    Returns:
        str: User ID
        
    Raises:
        WebSocketException: If authentication fails
    """
    settings = get_settings()
    
    try:
        # Validate token with auth service
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{settings.auth_service_url}/api/v1/auth/validate",
                headers={"Authorization": f"Bearer {token}"},
                timeout=5.0
            )
            
            if response.status_code == 200:
                user_data = response.json()
                user_id = user_data.get("user_id")
                
                if not user_id:
                    raise Exception("User ID not found in token")
                
                logger.debug(
                    "WebSocket user authenticated",
                    user_id=user_id
                )
                
                return user_id
            else:
                raise Exception(f"Auth service returned {response.status_code}")
                
    except Exception as e:
        logger.warning(
            "WebSocket authentication failed",
            error=str(e),
            token_prefix=token[:10] if token else None
        )
        from fastapi import WebSocketException
        raise WebSocketException(code=1008, reason="Authentication failed")