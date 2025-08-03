"""
Authentication and Authorization Core Module

This module handles JWT token creation, validation, password hashing,
and other authentication-related operations.
"""

from datetime import datetime, timedelta
from typing import Optional, Dict, Any
import secrets

from jose import JWTError, jwt
from passlib.context import CryptContext
import structlog

from src.core.config import get_settings
from src.core.exceptions import AuthenticationError, AuthorizationError


logger = structlog.get_logger(__name__)

# Password hashing context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Get settings
settings = get_settings()


class AuthManager:
    """
    Authentication manager for handling JWT tokens and password operations.
    
    Provides methods for token creation, validation, password hashing,
    and user authentication workflows.
    """
    
    def __init__(self):
        self.secret_key = settings.secret_key
        self.algorithm = settings.algorithm
        self.access_token_expire_minutes = settings.access_token_expire_minutes
        self.refresh_token_expire_days = settings.refresh_token_expire_days
    
    def create_access_token(
        self, 
        data: Dict[str, Any], 
        expires_delta: Optional[timedelta] = None
    ) -> str:
        """
        Create a JWT access token.
        
        Args:
            data: Token payload data
            expires_delta: Optional custom expiration time
            
        Returns:
            str: Encoded JWT token
        """
        to_encode = data.copy()
        
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(minutes=self.access_token_expire_minutes)
        
        to_encode.update({
            "exp": expire,
            "iat": datetime.utcnow(),
            "type": "access"
        })
        
        encoded_jwt = jwt.encode(to_encode, self.secret_key, algorithm=self.algorithm)
        
        logger.info(
            "Access token created",
            user_id=data.get("sub"),
            expires_at=expire.isoformat()
        )
        
        return encoded_jwt
    
    def create_refresh_token(
        self, 
        data: Dict[str, Any], 
        expires_delta: Optional[timedelta] = None
    ) -> str:
        """
        Create a JWT refresh token.
        
        Args:
            data: Token payload data
            expires_delta: Optional custom expiration time
            
        Returns:
            str: Encoded JWT refresh token
        """
        to_encode = data.copy()
        
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(days=self.refresh_token_expire_days)
        
        to_encode.update({
            "exp": expire,
            "iat": datetime.utcnow(),
            "type": "refresh",
            "jti": secrets.token_urlsafe(32)  # Unique token ID for revocation
        })
        
        encoded_jwt = jwt.encode(to_encode, self.secret_key, algorithm=self.algorithm)
        
        logger.info(
            "Refresh token created",
            user_id=data.get("sub"),
            expires_at=expire.isoformat(),
            token_id=to_encode["jti"]
        )
        
        return encoded_jwt
    
    def verify_token(self, token: str, token_type: str = "access") -> Dict[str, Any]:
        """
        Verify and decode a JWT token.
        
        Args:
            token: JWT token to verify
            token_type: Expected token type (access or refresh)
            
        Returns:
            Dict: Decoded token payload
            
        Raises:
            AuthenticationError: If token is invalid or expired
        """
        try:
            payload = jwt.decode(token, self.secret_key, algorithms=[self.algorithm])
            
            # Verify token type
            if payload.get("type") != token_type:
                raise AuthenticationError(f"Invalid token type. Expected {token_type}")
            
            # Check expiration
            exp = payload.get("exp")
            if exp and datetime.utcfromtimestamp(exp) < datetime.utcnow():
                raise AuthenticationError("Token has expired")
            
            logger.debug(
                "Token verified successfully",
                user_id=payload.get("sub"),
                token_type=token_type
            )
            
            return payload
            
        except JWTError as e:
            logger.warning("Token verification failed", error=str(e))
            raise AuthenticationError("Invalid token")
    
    def hash_password(self, password: str) -> str:
        """
        Hash a password using bcrypt.
        
        Args:
            password: Plain text password
            
        Returns:
            str: Hashed password
        """
        hashed = pwd_context.hash(password)
        logger.debug("Password hashed successfully")
        return hashed
    
    def verify_password(self, plain_password: str, hashed_password: str) -> bool:
        """
        Verify a password against its hash.
        
        Args:
            plain_password: Plain text password
            hashed_password: Hashed password from database
            
        Returns:
            bool: True if password matches
        """
        is_valid = pwd_context.verify(plain_password, hashed_password)
        logger.debug("Password verification", is_valid=is_valid)
        return is_valid
    
    def create_token_pair(self, user_data: Dict[str, Any]) -> Dict[str, str]:
        """
        Create both access and refresh tokens for a user.
        
        Args:
            user_data: User information for token payload
            
        Returns:
            Dict: Dictionary containing access_token and refresh_token
        """
        # Create token payload
        token_data = {
            "sub": user_data["id"],
            "email": user_data["email"],
            "organization_id": user_data.get("organization_id"),
            "roles": user_data.get("roles", []),
            "permissions": user_data.get("permissions", []),
        }
        
        # Create tokens
        access_token = self.create_access_token(token_data)
        refresh_token = self.create_refresh_token({"sub": user_data["id"]})
        
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": self.access_token_expire_minutes * 60,
        }
    
    def refresh_access_token(self, refresh_token: str) -> Dict[str, str]:
        """
        Create a new access token using a refresh token.
        
        Args:
            refresh_token: Valid refresh token
            
        Returns:
            Dict: New access token information
            
        Raises:
            AuthenticationError: If refresh token is invalid
        """
        # Verify refresh token
        payload = self.verify_token(refresh_token, "refresh")
        user_id = payload.get("sub")
        
        if not user_id:
            raise AuthenticationError("Invalid refresh token payload")
        
        # Here you would typically fetch fresh user data from database
        # For now, we'll create a minimal token
        token_data = {"sub": user_id}
        
        access_token = self.create_access_token(token_data)
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": self.access_token_expire_minutes * 60,
        }
    
    def extract_user_from_token(self, token: str) -> Dict[str, Any]:
        """
        Extract user information from a valid access token.
        
        Args:
            token: JWT access token
            
        Returns:
            Dict: User information from token
        """
        payload = self.verify_token(token, "access")
        
        return {
            "user_id": payload.get("sub"),
            "email": payload.get("email"),
            "organization_id": payload.get("organization_id"),
            "roles": payload.get("roles", []),
            "permissions": payload.get("permissions", []),
        }
    
    def check_permission(self, user_permissions: list, required_permission: str) -> bool:
        """
        Check if user has a specific permission.
        
        Args:
            user_permissions: List of user permissions
            required_permission: Required permission string
            
        Returns:
            bool: True if user has permission
        """
        has_permission = required_permission in user_permissions
        
        logger.debug(
            "Permission check",
            required_permission=required_permission,
            has_permission=has_permission
        )
        
        return has_permission
    
    def check_role(self, user_roles: list, required_role: str) -> bool:
        """
        Check if user has a specific role.
        
        Args:
            user_roles: List of user roles
            required_role: Required role string
            
        Returns:
            bool: True if user has role
        """
        has_role = required_role in user_roles
        
        logger.debug(
            "Role check",
            required_role=required_role,
            has_role=has_role
        )
        
        return has_role


# Global auth manager instance
auth_manager = AuthManager()


# Utility functions
def create_user_tokens(user_data: Dict[str, Any]) -> Dict[str, str]:
    """
    Create authentication tokens for a user.
    
    Args:
        user_data: User information
        
    Returns:
        Dict: Token information
    """
    return auth_manager.create_token_pair(user_data)


def verify_user_token(token: str) -> Dict[str, Any]:
    """
    Verify a user's access token and extract user info.
    
    Args:
        token: JWT access token
        
    Returns:
        Dict: User information
    """
    return auth_manager.extract_user_from_token(token)


def hash_user_password(password: str) -> str:
    """
    Hash a user's password.
    
    Args:
        password: Plain text password
        
    Returns:
        str: Hashed password
    """
    return auth_manager.hash_password(password)


def verify_user_password(password: str, hashed: str) -> bool:
    """
    Verify a user's password.
    
    Args:
        password: Plain text password
        hashed: Hashed password
        
    Returns:
        bool: True if password is correct
    """
    return auth_manager.verify_password(password, hashed)