"""
Database Connection Management

This module handles database connections, session management,
and provides utilities for database operations across the ETL service.
"""

import asyncio
from contextlib import asynccontextmanager
from typing import AsyncGenerator, Optional

import structlog
from sqlalchemy import text
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.pool import NullPool, QueuePool

from src.core.config import get_settings


logger = structlog.get_logger(__name__)


class Base(DeclarativeBase):
    """
    Base class for all SQLAlchemy models.
    
    This provides common functionality and ensures consistent
    table naming and column definitions across all models.
    """
    pass


class DatabaseManager:
    """
    Database connection manager for the ETL service.
    
    Handles connection pooling, session management, and provides
    utilities for database operations with proper error handling.
    """
    
    def __init__(self):
        self._engine: Optional[AsyncEngine] = None
        self._session_factory: Optional[async_sessionmaker[AsyncSession]] = None
        self._settings = get_settings()
    
    async def connect(self) -> None:
        """
        Initialize database connections and session factory.
        
        Creates the async engine with proper connection pooling
        and initializes the session factory for dependency injection.
        """
        try:
            logger.info("Initializing database connections")
            
            # Create async engine with connection pooling
            self._engine = create_async_engine(
                self._settings.database_url,
                poolclass=QueuePool if not self._settings.is_development else NullPool,
                pool_size=self._settings.database_pool_size,
                max_overflow=self._settings.database_max_overflow,
                pool_timeout=self._settings.database_pool_timeout,
                pool_pre_ping=True,  # Validate connections before use
                echo=self._settings.debug,  # Log SQL queries in debug mode
                future=True,
            )
            
            # Create session factory
            self._session_factory = async_sessionmaker(
                bind=self._engine,
                class_=AsyncSession,
                expire_on_commit=False,
                autoflush=True,
                autocommit=False,
            )
            
            # Test the connection
            await self.health_check()
            
            logger.info(
                "Database connections initialized successfully",
                database_url=self._settings.database_url.split("@")[1] if "@" in self._settings.database_url else "***",
                pool_size=self._settings.database_pool_size,
            )
            
        except Exception as e:
            logger.error("Failed to initialize database connections", error=str(e))
            raise
    
    async def disconnect(self) -> None:
        """
        Close database connections and cleanup resources.
        
        Properly closes the engine and all associated connections
        to ensure clean shutdown.
        """
        if self._engine:
            logger.info("Closing database connections")
            await self._engine.dispose()
            self._engine = None
            self._session_factory = None
            logger.info("Database connections closed")
    
    async def health_check(self) -> bool:
        """
        Check database connectivity and health.
        
        Performs a simple query to verify that the database
        is accessible and responding correctly.
        
        Returns:
            bool: True if database is healthy, False otherwise
        """
        if not self._engine:
            return False
        
        try:
            async with self._engine.begin() as conn:
                result = await conn.execute(text("SELECT 1"))
                return result.scalar() == 1
        except Exception as e:
            logger.error("Database health check failed", error=str(e))
            return False
    
    @asynccontextmanager
    async def get_session(self) -> AsyncGenerator[AsyncSession, None]:
        """
        Get a database session with automatic cleanup.
        
        Provides a database session that automatically handles
        commit/rollback and cleanup operations.
        
        Yields:
            AsyncSession: Database session for operations
            
        Example:
            async with database_manager.get_session() as session:
                result = await session.execute(select(User))
                users = result.scalars().all()
        """
        if not self._session_factory:
            raise RuntimeError("Database not initialized. Call connect() first.")
        
        async with self._session_factory() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise
            finally:
                await session.close()
    
    async def get_session_dependency(self) -> AsyncGenerator[AsyncSession, None]:
        """
        FastAPI dependency for database sessions.
        
        This is used as a FastAPI dependency to inject database
        sessions into route handlers with proper cleanup.
        
        Yields:
            AsyncSession: Database session for the request
        """
        async with self.get_session() as session:
            yield session
    
    @property
    def engine(self) -> AsyncEngine:
        """
        Get the database engine.
        
        Returns:
            AsyncEngine: The SQLAlchemy async engine
            
        Raises:
            RuntimeError: If database is not initialized
        """
        if not self._engine:
            raise RuntimeError("Database not initialized. Call connect() first.")
        return self._engine
    
    @property
    def session_factory(self) -> async_sessionmaker[AsyncSession]:
        """
        Get the session factory.
        
        Returns:
            async_sessionmaker: The SQLAlchemy session factory
            
        Raises:
            RuntimeError: If database is not initialized
        """
        if not self._session_factory:
            raise RuntimeError("Database not initialized. Call connect() first.")
        return self._session_factory


# Global database manager instance
database_manager = DatabaseManager()


# FastAPI dependency for database sessions
async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """
    FastAPI dependency for database sessions.
    
    This function is used as a dependency in FastAPI route handlers
    to provide database sessions with automatic cleanup.
    
    Yields:
        AsyncSession: Database session for the request
        
    Example:
        @app.get("/users")
        async def get_users(db: AsyncSession = Depends(get_db_session)):
            result = await db.execute(select(User))
            return result.scalars().all()
    """
    async with database_manager.get_session() as session:
        yield session


# Utility functions for common database operations

async def execute_query(query: str, params: Optional[dict] = None) -> any:
    """
    Execute a raw SQL query with parameters.
    
    Args:
        query: SQL query string
        params: Optional query parameters
        
    Returns:
        Query result
        
    Example:
        result = await execute_query(
            "SELECT * FROM users WHERE email = :email",
            {"email": "user@example.com"}
        )
    """
    async with database_manager.get_session() as session:
        result = await session.execute(text(query), params or {})
        return result


async def execute_transaction(operations: list) -> None:
    """
    Execute multiple operations in a single transaction.
    
    Args:
        operations: List of async functions to execute
        
    Example:
        await execute_transaction([
            lambda session: session.add(user),
            lambda session: session.add(profile),
        ])
    """
    async with database_manager.get_session() as session:
        for operation in operations:
            await operation(session)


# Connection retry decorator
def with_db_retry(max_retries: int = 3, delay: float = 1.0):
    """
    Decorator to retry database operations on connection failures.
    
    Args:
        max_retries: Maximum number of retry attempts
        delay: Delay between retries in seconds
        
    Returns:
        Decorated function with retry logic
    """
    def decorator(func):
        async def wrapper(*args, **kwargs):
            last_exception = None
            
            for attempt in range(max_retries + 1):
                try:
                    return await func(*args, **kwargs)
                except Exception as e:
                    last_exception = e
                    if attempt < max_retries:
                        logger.warning(
                            "Database operation failed, retrying",
                            attempt=attempt + 1,
                            max_retries=max_retries,
                            error=str(e)
                        )
                        await asyncio.sleep(delay * (2 ** attempt))  # Exponential backoff
                    else:
                        logger.error(
                            "Database operation failed after all retries",
                            attempts=max_retries + 1,
                            error=str(e)
                        )
            
            raise last_exception
        
        return wrapper
    return decorator