"""
Authentication API Endpoints

This module handles user authentication including login, registration,
token refresh, and password management.
"""

from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import structlog

from src.core.database import get_db_session
from src.core.auth import auth_manager
from src.core.exceptions import AuthenticationError, ValidationError
from src.models.user import (
    User, Organization, UserOrganization,
    LoginRequest, LoginResponse, RefreshTokenRequest, RefreshTokenResponse,
    UserCreate, UserResponse, ChangePasswordRequest
)
from src.services.user_service import UserService
from src.services.organization_service import OrganizationService


logger = structlog.get_logger(__name__)
router = APIRouter()


@router.post("/login", response_model=LoginResponse)
async def login(
    login_data: LoginRequest,
    db: AsyncSession = Depends(get_db_session)
):
    """
    Authenticate user and return access tokens.
    
    Args:
        login_data: Login credentials
        db: Database session
        
    Returns:
        LoginResponse: User information and tokens
        
    Raises:
        HTTPException: If authentication fails
    """
    try:
        user_service = UserService(db)
        
        # Authenticate user
        user = await user_service.authenticate_user(
            email=login_data.email,
            password=login_data.password
        )
        
        if not user:
            logger.warning("Login attempt failed", email=login_data.email)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )
        
        # Check if user account is active
        if not user.is_active():
            logger.warning("Login attempt for inactive user", user_id=str(user.id))
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Account is not active"
            )
        
        # Get user's organization membership
        user_org = await user_service.get_user_organization_membership(user.id)
        
        # Prepare user data for token
        user_data = {
            "id": str(user.id),
            "email": user.email,
            "organization_id": str(user_org.organization_id) if user_org else None,
            "roles": [user_org.role] if user_org else [],
            "permissions": user_org.permissions if user_org else [],
        }
        
        # Create tokens
        tokens = auth_manager.create_token_pair(user_data)
        
        # Update last login
        await user_service.update_last_login(user.id)
        
        # Prepare response
        user_response = await user_service.get_user_with_organization(user.id)
        
        logger.info("User logged in successfully", user_id=str(user.id))
        
        return LoginResponse(
            **tokens,
            user=user_response
        )
        
    except AuthenticationError as e:
        logger.warning("Authentication error", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e)
        )
    except Exception as e:
        logger.error("Login error", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Login failed"
        )


@router.post("/register", response_model=UserResponse)
async def register(
    user_data: UserCreate,
    db: AsyncSession = Depends(get_db_session)
):
    """
    Register a new user account.
    
    Args:
        user_data: User registration data
        db: Database session
        
    Returns:
        UserResponse: Created user information
        
    Raises:
        HTTPException: If registration fails
    """
    try:
        user_service = UserService(db)
        org_service = OrganizationService(db)
        
        # Check if user already exists
        existing_user = await user_service.get_user_by_email(user_data.email)
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User with this email already exists"
            )
        
        # Create user
        user = await user_service.create_user(user_data)
        
        # Create or get organization
        if user_data.organization_name:
            # Create new organization
            org_slug = user_data.organization_name.lower().replace(" ", "-")
            organization = await org_service.create_organization(
                name=user_data.organization_name,
                slug=org_slug,
                owner_id=user.id
            )
        else:
            # Get default organization
            organization = await org_service.get_default_organization()
            if not organization:
                # Create default organization
                organization = await org_service.create_organization(
                    name="Default Organization",
                    slug="default",
                    owner_id=user.id
                )
        
        # Add user to organization
        await user_service.add_user_to_organization(
            user_id=user.id,
            organization_id=organization.id,
            role="owner" if user_data.organization_name else "member"
        )
        
        logger.info("User registered successfully", user_id=str(user.id))
        
        return UserResponse.from_orm(user)
        
    except ValidationError as e:
        logger.warning("Registration validation error", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error("Registration error", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Registration failed"
        )


@router.post("/refresh", response_model=RefreshTokenResponse)
async def refresh_token(
    refresh_data: RefreshTokenRequest,
    db: AsyncSession = Depends(get_db_session)
):
    """
    Refresh access token using refresh token.
    
    Args:
        refresh_data: Refresh token data
        db: Database session
        
    Returns:
        RefreshTokenResponse: New access token
        
    Raises:
        HTTPException: If refresh fails
    """
    try:
        # Verify refresh token and get user ID
        payload = auth_manager.verify_token(refresh_data.refresh_token, "refresh")
        user_id = payload.get("sub")
        
        if not user_id:
            raise AuthenticationError("Invalid refresh token")
        
        # Get fresh user data
        user_service = UserService(db)
        user = await user_service.get_user_by_id(user_id)
        
        if not user or not user.is_active():
            raise AuthenticationError("User not found or inactive")
        
        # Get user's organization membership
        user_org = await user_service.get_user_organization_membership(user.id)
        
        # Prepare user data for new token
        user_data = {
            "id": str(user.id),
            "email": user.email,
            "organization_id": str(user_org.organization_id) if user_org else None,
            "roles": [user_org.role] if user_org else [],
            "permissions": user_org.permissions if user_org else [],
        }
        
        # Create new access token
        access_token = auth_manager.create_access_token(user_data)
        
        logger.info("Token refreshed successfully", user_id=str(user.id))
        
        return RefreshTokenResponse(
            access_token=access_token,
            expires_in=auth_manager.access_token_expire_minutes * 60
        )
        
    except AuthenticationError as e:
        logger.warning("Token refresh error", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e)
        )
    except Exception as e:
        logger.error("Token refresh error", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Token refresh failed"
        )


@router.post("/logout")
async def logout():
    """
    Logout user (client-side token removal).
    
    Note: In a production system, you might want to implement
    token blacklisting for additional security.
    
    Returns:
        dict: Success message
    """
    # In a stateless JWT system, logout is typically handled client-side
    # by removing the tokens from storage. For additional security,
    # you could implement a token blacklist here.
    
    logger.info("User logged out")
    
    return {"message": "Logged out successfully"}


@router.post("/change-password")
async def change_password(
    password_data: ChangePasswordRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session)
):
    """
    Change user's password.
    
    Args:
        password_data: Password change data
        current_user: Current authenticated user
        db: Database session
        
    Returns:
        dict: Success message
        
    Raises:
        HTTPException: If password change fails
    """
    try:
        user_service = UserService(db)
        
        # Verify current password
        user = current_user.user
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        if not auth_manager.verify_password(password_data.current_password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect"
            )
        
        # Update password
        await user_service.update_password(user.id, password_data.new_password)
        
        logger.info("Password changed successfully", user_id=str(user.id))
        
        return {"message": "Password changed successfully"}
        
    except Exception as e:
        logger.error("Password change error", error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Password change failed"
        )


# Import the middleware
from src.middleware.auth import get_current_user, CurrentUser