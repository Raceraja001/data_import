"""
Pytest Configuration and Fixtures

This module provides common test fixtures and configuration
for the ETL service test suite.
"""

import asyncio
import pytest
import pytest_asyncio
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.pool import StaticPool

from src.main import app
from src.core.database import Base, get_db_session
from src.core.config import get_settings


# Test database URL (in-memory SQLite for fast tests)
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"


@pytest.fixture(scope="session")
def event_loop():
    """Create an instance of the default event loop for the test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture
async def test_engine():
    """Create test database engine."""
    engine = create_async_engine(
        TEST_DATABASE_URL,
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
        echo=False,
    )
    
    # Create all tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    yield engine
    
    # Clean up
    await engine.dispose()


@pytest_asyncio.fixture
async def test_session(test_engine):
    """Create test database session."""
    async_session = async_sessionmaker(
        bind=test_engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )
    
    async with async_session() as session:
        yield session


@pytest_asyncio.fixture
async def test_client(test_session):
    """Create test HTTP client with database override."""
    
    async def override_get_db():
        yield test_session
    
    app.dependency_overrides[get_db_session] = override_get_db
    
    async with AsyncClient(app=app, base_url="http://test") as client:
        yield client
    
    # Clean up
    app.dependency_overrides.clear()


@pytest.fixture
def test_settings():
    """Get test settings."""
    return get_settings()


@pytest.fixture
def sample_excel_file():
    """Create sample Excel file for testing."""
    import io
    import pandas as pd
    
    # Create sample data
    data = {
        'Name': ['John Doe', 'Jane Smith', 'Bob Johnson'],
        'Email': ['john@example.com', 'jane@example.com', 'bob@example.com'],
        'Age': [30, 25, 35],
        'Department': ['Engineering', 'Marketing', 'Sales']
    }
    
    df = pd.DataFrame(data)
    
    # Create Excel file in memory
    excel_buffer = io.BytesIO()
    df.to_excel(excel_buffer, index=False, engine='openpyxl')
    excel_buffer.seek(0)
    
    return excel_buffer.getvalue()


@pytest.fixture
def sample_csv_file():
    """Create sample CSV file for testing."""
    import io
    import pandas as pd
    
    # Create sample data
    data = {
        'Name': ['John Doe', 'Jane Smith', 'Bob Johnson'],
        'Email': ['john@example.com', 'jane@example.com', 'bob@example.com'],
        'Age': [30, 25, 35],
        'Department': ['Engineering', 'Marketing', 'Sales']
    }
    
    df = pd.DataFrame(data)
    
    # Create CSV file in memory
    csv_buffer = io.StringIO()
    df.to_csv(csv_buffer, index=False)
    csv_buffer.seek(0)
    
    return csv_buffer.getvalue().encode('utf-8')


@pytest.fixture
def mock_user():
    """Create mock user for testing."""
    return {
        "user_id": "test-user-123",
        "email": "test@example.com",
        "organization_id": "test-org-123",
        "roles": ["user"],
        "permissions": ["etl:read", "etl:write"],
    }


@pytest.fixture
def auth_headers(mock_user):
    """Create authentication headers for testing."""
    # This would normally create a valid JWT token
    # For testing, we'll use a mock token
    return {
        "Authorization": "Bearer mock-jwt-token"
    }


# Async test markers
pytest_plugins = ('pytest_asyncio',)