#!/bin/bash

echo "🚀 Starting ETL Data Import Tool..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Check if Docker Compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

echo "📦 Building and starting services..."

# Start all services
docker-compose up --build -d

echo "⏳ Waiting for services to be ready..."

# Wait for services to be healthy
sleep 30

echo "🔍 Checking service health..."

# Check ETL Service
if curl -f http://localhost:8001/health > /dev/null 2>&1; then
    echo "✅ ETL Service is running at http://localhost:8001"
else
    echo "❌ ETL Service is not responding"
fi

# Check Web App
if curl -f http://localhost:3000 > /dev/null 2>&1; then
    echo "✅ Web App is running at http://localhost:3000"
else
    echo "❌ Web App is not responding"
fi

# Check MinIO
if curl -f http://localhost:9001 > /dev/null 2>&1; then
    echo "✅ MinIO Console is running at http://localhost:9001"
else
    echo "❌ MinIO Console is not responding"
fi

echo ""
echo "🎉 ETL Data Import Tool is ready!"
echo ""
echo "📱 Access the application:"
echo "   Web App: http://localhost:3000"
echo "   API Docs: http://localhost:8001/docs"
echo "   MinIO Console: http://localhost:9001 (admin/minioadmin)"
echo ""
echo "🛠️  Useful commands:"
echo "   View logs: docker-compose logs -f"
echo "   Stop services: docker-compose down"
echo "   Restart services: docker-compose restart"
echo ""