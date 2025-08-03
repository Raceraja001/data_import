"""
Organization Service

This module provides business logic for organization management operations
including organization creation, updates, and membership management.
"""

from typing import Optional, List
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import structlog

from src.models.user import Organization, UserOrganization, OrganizationCreate, OrganizationUpdate
from src.core.exceptions import ValidationError, ResourceNotFoundError


logger = structlog.get_logger(__name__)


class OrganizationService:
    """
    Service class for organization management operations.
    
    Provides methods for organization CRUD operations and membership management.
    """
    
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def create_organization(
        self, 
        name: str, 
        slug: str, 
        owner_id: UUID,
        domain: Optional[str] = None
    ) -> Organization:
        """
        Create a new organization.
        
        Args:
            name: Organization name
            slug: Organization slug (unique identifier)
            owner_id: User ID of the organization owner
            domain: Optional organization domain
            
        Returns:
            Organization: Created organization instance
            
        Raises:
            ValidationError: If organization data is invalid
        """
        try:
            # Check if slug already exists
            existing = await self.get_organization_by_slug(slug)
            if existing:
                raise ValidationError(f"Organization with slug '{slug}' already exists")
            
            # Create organization
            organization = Organization(
                name=name,
                slug=slug,
                domain=domain,
                settings={},
                subscription_plan="free",
                subscription_status="active"
            )
            
            self.db.add(organization)
            await self.db.commit()
            await self.db.refresh(organization)
            
            logger.info(
                "Organization created successfully",
                organization_id=str(organization.id),
                name=name,
                slug=slug
            )
            
            return organization
            
        except Exception as e:
            await self.db.rollback()
            logger.error("Failed to create organization", error=str(e))
            raise ValidationError(f"Failed to create organization: {str(e)}")
    
    async def get_organization_by_id(self, organization_id: UUID) -> Optional[Organization]:
        """
        Get organization by ID.
        
        Args:
            organization_id: Organization ID
            
        Returns:
            Optional[Organization]: Organization instance if found
        """
        try:
            result = await self.db.execute(
                select(Organization).where(Organization.id == organization_id)
            )
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error("Failed to get organization by ID", organization_id=str(organization_id), error=str(e))
            return None
    
    async def get_organization_by_slug(self, slug: str) -> Optional[Organization]:
        """
        Get organization by slug.
        
        Args:
            slug: Organization slug
            
        Returns:
            Optional[Organization]: Organization instance if found
        """
        try:
            result = await self.db.execute(
                select(Organization).where(Organization.slug == slug)
            )
            return result.scalar_one_or_none()
        except Exception as e:
            logger.error("Failed to get organization by slug", slug=slug, error=str(e))
            return None
    
    async def get_default_organization(self) -> Optional[Organization]:
        """
        Get the default organization.
        
        Returns:
            Optional[Organization]: Default organization if exists
        """
        return await self.get_organization_by_slug("default")
    
    async def update_organization(
        self, 
        organization_id: UUID, 
        organization_data: OrganizationUpdate
    ) -> Optional[Organization]:
        """
        Update organization information.
        
        Args:
            organization_id: Organization ID
            organization_data: Organization update data
            
        Returns:
            Optional[Organization]: Updated organization instance
            
        Raises:
            ResourceNotFoundError: If organization not found
        """
        try:
            organization = await self.get_organization_by_id(organization_id)
            if not organization:
                raise ResourceNotFoundError("Organization not found")
            
            # Update fields
            update_data = organization_data.dict(exclude_unset=True)
            for field, value in update_data.items():
                setattr(organization, field, value)
            
            await self.db.commit()
            await self.db.refresh(organization)
            
            logger.info("Organization updated successfully", organization_id=str(organization_id))
            
            return organization
            
        except Exception as e:
            await self.db.rollback()
            logger.error("Failed to update organization", organization_id=str(organization_id), error=str(e))
            raise
    
    async def get_organization_members(self, organization_id: UUID) -> List[UserOrganization]:
        """
        Get all members of an organization.
        
        Args:
            organization_id: Organization ID
            
        Returns:
            List[UserOrganization]: List of organization memberships
        """
        try:
            result = await self.db.execute(
                select(UserOrganization)
                .where(UserOrganization.organization_id == organization_id)
                .order_by(UserOrganization.joined_at)
            )
            return result.scalars().all()
        except Exception as e:
            logger.error("Failed to get organization members", organization_id=str(organization_id), error=str(e))
            return []