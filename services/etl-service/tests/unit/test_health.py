"""
Unit tests for health check endpoints.
"""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_basic_health_check(test_client: AsyncClient):
    """Test basic health check endpoint."""
    response = await test_client.get("/api/v1/health/")
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["status"] == "healthy"
    assert data["service"] == "etl-service"
    assert data["version"] == "1.0.0"
    assert "environment" in data


@pytest.mark.asyncio
async def test_liveness_check(test_client: AsyncClient):
    """Test Kubernetes liveness probe."""
    response = await test_client.get("/api/v1/health/live")
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["status"] == "alive"
    assert data["service"] == "etl-service"


@pytest.mark.asyncio
async def test_readiness_check(test_client: AsyncClient):
    """Test Kubernetes readiness probe."""
    response = await test_client.get("/api/v1/health/ready")
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["status"] == "ready"
    assert data["service"] == "etl-service"


@pytest.mark.asyncio
async def test_detailed_health_check(test_client: AsyncClient):
    """Test detailed health check with dependencies."""
    response = await test_client.get("/api/v1/health/detailed")
    
    assert response.status_code == 200
    data = response.json()
    
    assert data["service"] == "etl-service"
    assert data["version"] == "1.0.0"
    assert "checks" in data
    assert "database" in data["checks"]