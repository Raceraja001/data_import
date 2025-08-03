"""
User Service

This module provides business logic for user management operations
including user creation, authentication, and profile management.
"""

from typing import Optional, List
from uuid import UUID
from datetime import datetime

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from sqlalchemy.orm import selectinload
import structlog

from src.models.user import (
    User, Organization, UserOrganization, UserStatus, UserRole,
    UserCreate, UserUpdate, UserWithOrganization
)
from src.core.auth import auth_manager
from src.core.exceptions import ValidationError, ResourceNotFoundError


logger = structlog.get_logger(__name__)


class UserService:
    """
    Service class for user management operations.
    
    Provides methods for user CRUD operations, authentication,
    and organization membership management.
    """
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def create_user(self, user_data: UserCreate) -> User:
        """
        Create a new user account.
        
        Args:
            user_data: User creation data
            
        Returns:
            User: Created user instance
            
        Raises:
            ValidationError: If user data is invalid
        """
        try:
            # Hash password
            password_hash = auth_manager.hash_password(user_data.password)
            
            # Create user instance
            user = User(
                email=user_data.email,
                password_hash=password_hash,
                first_name=user_data.first_name,
                last_name=user_data.last_name,
                timezone=user_data.timezone,
                language=user_data.language,
                status=UserStatus.ACTIVE,
                email_verified=False,  # Would be verified via email in production
            )
            
            # Add to database
            self.db.add(user)
            await self.db.commit()
            await self.db.refresh(user)
            
            logger.info("User created successfully", user_id=str(user.id), email=user.email)
            
            return user
            
        except Exception as e:
            await self.db.rollback()
            logger.error("Failed to create user", error=str(e))
            raise ValidationError(f"Failed to create user: {str(e)}")
    
    async def get_user_by_id(self, user_id: UUID) -> Optional[User]:
        """
        Get user by ID.
        
        Args:
            user_id: User ID
            
        Returns:
            Optional[User]: User instance if found
        """
        try:
            result = await self.db.execute(
                select(User).where(User.id == user_id)
            )
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error("Failed to get user by ID", user_id=str(user_id), error=str(e))
            return None
    
    async def get_user_by_email(self, email: str) -> Optional[User]:
        """
        Get user by email address.
        
        Args:
            email: User email address
            
        Returns:
            Optional[User]: User instance if found
        """
        try:
            result = await self.db.execute(
                select(User).where(User.email == email)
            )
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error("Failed to get user by email", email=email, error=str(e))
            return None
    
    async def authenticate_user(self, email: str, password: str) -> Optional[User]:
        """
        Authenticate user with email and password.
        
        Args:
            email: User email address
            password: Plain text password
            
        Returns:
            Optional[User]: User instance if authentication successful
        """
        try:
            # Get user by email
            user = await self.get_user_by_email(email)
            if not user:
                logger.debug("Authentication failed: user not found", email=email)
                return None
            
            # Verify password
            if not auth_manager.verify_password(password, user.password_hash):
                logger.debug("Authentication failed: invalid password", email=email)
                return None
            
            logger.info("User authenticated successfully", user_id=str(user.id))
            return user
            
        except Exception as e:
            logger.error("Authentication error", email=email, error=str(e))
            return None
    
    async def update_user(self, user_id: UUID, user_data: UserUpdate) -> Optional[User]:
        """
        Update user profile information.
        
        Args:
            user_id: User ID
            user_data: User update data
            
        Returns:
            Optional[User]: Updated user instance
            
        Raises:
            ResourceNotFoundError: If user not found
        """
        try:
            user = await self.get_user_by_id(user_id)
            if not user:
                raise ResourceNotFoundError("User not found")
            
            # Update fields
            update_data = user_data.dict(exclude_unset=True)
            for field, value in update_data.items():
                setattr(user, field, value)
            
            user.updated_at = datetime.utcnow()
            
            await self.db.commit()
            await self.db.refresh(user)
            
            logger.info("User updated successfully", user_id=str(user_id))
            
            return user
            
        except Exception as e:
            await self.db.rollback()
            logger.error("Failed to update user", user_id=str(user_id), error=str(e))
            raise
    
    async def update_password(self, user_id: UUID, new_password: str) -> bool:
        """
        Update user's password.
        
        Args:
            user_id: User ID
            new_password: New plain text password
            
        Returns:
            bool: True if password updated successfully
            
        Raises:
            ResourceNotFoundError: If user not found
        """
        try:
            user = await self.get_user_by_id(user_id)
            if not user:
                raise ResourceNotFoundError("User not found")
            
            # Hash new password
            user.password_hash = auth_manager.hash_password(new_password)
            user.updated_at = datetime.utcnow()
            
            await self.db.commit()
            
            logger.info("Password updated successfully", user_id=str(user_id))
            
            return True
            
        except Exception as e:
            await self.db.rollback()
            logger.error("Failed to update password", user_id=str(user_id), error=str(e))
            raise
    
    async def update_last_login(self, user_id: UUID) -> bool:
        """
        Update user's last login timestamp.
        
        Args:
            user_id: User ID
            
        Returns:
            bool: True if updated successfully
        """
        try:
            user = await self.get_user_by_id(user_id)
            if user:
                user.update_last_login()
                await self.db.commit()
                logger.debug("Last login updated", user_id=str(user_id))
                return True
            return False
        except Exception as e:
            await self.db.rollback()
            logger.error("Failed to update last login", user_id=str(user_id), error=str(e))
            return False
    
    async def get_user_organization_membership(self, user_id: UUID) -> Optional[UserOrganization]:
        """
        Get user's organization membership.
        
        Args:
            user_id: User ID
            
        Returns:
            Optional[UserOrganization]: User organization membership
        """
        try:
            result = await self.db.execute(
                select(UserOrganization)
                .options(selectinload(UserOrganization.organization))
                .where(UserOrganization.user_id == user_id)
                .limit(1)  # For now, assume one organization per user
            )
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error("Failed to get user organization", user_id=str(user_id), error=str(e))
            return None
    
    async def add_user_to_organization(
        self, 
        user_id: UUID, 
        organization_id: UUID, 
        role: str = UserRole.MEMBER,
        permissions: List[str] = None
    ) -> UserOrganization:
        """
        Add user to organization with specified role.
        
        Args:
            user_id: User ID
            organization_id: Organization ID
            role: User role in organization
            permissions: List of permissions
            
        Returns:
            UserOrganization: Created membership
        """
        try:
            # Check if membership already exists
            existing = await self.db.execute(
                select(UserOrganization).where(
                    and_(
                        UserOrganization.user_id == user_id,
                        UserOrganization.organization_id == organization_id
                    )
                )
            )
            
            if existing.scalar_one_or_none():
                raise ValidationError("User is already a member of this organization")
            
            # Create membership
            membership = UserOrganization(
                user_id=user_id,
                organization_id=organization_id,
                role=role,
                permissions=permissions or self._get_default_permissions(role)
            )
            
            self.db.add(membership)
            await self.db.commit()
            await self.db.refresh(membership)
            
            logger.info(
                "User added to organization",
                user_id=str(user_id),
                organization_id=str(organization_id),
                role=role
            )
            
            return membership
            
        except Exception as e:
            await self.db.rollback()
            logger.error("Failed to add user to organization", error=str(e))
            raise
    
    async def get_user_with_organization(self, user_id: UUID) -> Optional[UserWithOrganization]:
        """
        Get user with organization information.
        
        Args:
            user_id: User ID
            
        Returns:
            Optional[UserWithOrganization]: User with organization data
        """
        try:
            # Get user
            user = await self.get_user_by_id(user_id)
            if not user:
                return None
            
            # Get organization membership
            membership = await self.get_user_organization_membership(user_id)
            
            # Build response
            user_data = UserWithOrganization.from_orm(user)
            
            if membership:
                user_data.organization = membership.organization
                user_data.role = membership.role
                user_data.permissions = membership.permissions or []
            else:
                user_data.organization = None
                user_data.role = None
                user_data.permissions = []
            
            return user_data
            
        except Exception as e:
            logger.error("Failed to get user with organization", user_id=str(user_id), error=str(e))
            return None
    
    def _get_default_permissions(self, role: str) -> List[str]:
        """
        Get default permissions for a role.
        
        Args:
            role: User role
            
        Returns:
            List[str]: Default permissions for the role
        """
        permission_map = {
            UserRole.OWNER: [
                "users:read", "users:write", "users:delete",
                "organizations:read", "organizations:write", "organizations:delete",
                "etl:read", "etl:write", "etl:delete",
                "reports:read", "reports:write", "reports:delete",
                "settings:read", "settings:write"
            ],
            UserRole.ADMIN: [
                "users:read", "users:write",
                "organizations:read", "organizations:write",
                "etl:read", "etl:write", "etl:delete",
                "reports:read", "reports:write", "reports:delete",
                "settings:read", "settings:write"
            ],
            UserRole.MANAGER: [
                "users:read",
                "organizations:read",
                "etl:read", "etl:write",
                "reports:read", "reports:write",
                "settings:read"
            ],
            UserRole.MEMBER: [
                "etl:read", "etl:write",
                "reports:read", "reports:write"
            ],
            UserRole.VIEWER: [
                "etl:read",
                "reports:read"
            ]
        }
        
        return permission_map.get(role, [])