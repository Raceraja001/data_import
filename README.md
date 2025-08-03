# ETL Data Import Tool

A comprehensive web application for uploading Excel files, mapping columns to database fields, and monitoring data import processes in real-time.

## 🚀 Features

- **File Upload**: Drag-and-drop Excel file upload with validation
- **Column Mapping**: Interactive column mapping with auto-suggestions
- **Real-time Progress**: Live progress tracking with WebSocket updates
- **Import Monitoring**: Comprehensive dashboard for managing import sessions
- **Responsive Design**: Mobile-optimized interface that works on all devices
- **Error Handling**: Detailed error reporting and validation feedback

## 📋 Prerequisites

- Docker Desktop
- Docker Compose
- 8GB+ RAM recommended
- Ports 3000, 8001, 5432, 6379, 9000, 9001 available

## 🏃‍♂️ Quick Start

### Option 1: Using the startup script (Recommended)

**Windows:**
```bash
start.bat
```

**Linux/Mac:**
```bash
./start.sh
```

### Option 2: Manual Docker Compose

```bash
# Start all services
docker-compose up --build -d

# Check logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 🌐 Access Points

Once running, you can access:

- **Web Application**: http://localhost:3000
- **API Documentation**: http://localhost:8001/docs
- **MinIO Console**: http://localhost:9001 (admin/minioadmin)

## 📱 How to Use

### 1. Upload Files
- Navigate to http://localhost:3000
- Drag and drop an Excel file (.xlsx, .xls) or click to browse
- Files up to 100MB are supported
- View file preview and metadata

### 2. Map Columns
- After upload, proceed to column mapping
- Drag source columns to target fields
- Use auto-mapping for intelligent suggestions
- Configure data types and validation rules

### 3. Monitor Progress
- Start the import process
- Watch real-time progress updates
- View errors and warnings as they occur
- Get completion notifications

### 4. Review Results
- Access the monitoring dashboard
- View import history and statistics
- Export reports and error logs
- Manage active sessions

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Web App       │    │   ETL Service   │    │   PostgreSQL    │
│   (React)       │◄──►│   (FastAPI)     │◄──►│   Database      │
│   Port: 3000    │    │   Port: 8001    │    │   Port: 5432    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │              ┌─────────────────┐    ┌─────────────────┐
         │              │     Redis       │    │     MinIO       │
         └──────────────►│   (Cache)       │    │ (File Storage)  │
                        │   Port: 6379    │    │   Port: 9000    │
                        └─────────────────┘    └─────────────────┘
```

## 🔧 Development

### Backend (ETL Service)
```bash
cd services/etl-service
pip install -r requirements.txt
python -m uvicorn src.main:app --reload --port 8001
```

### Frontend (Web App)
```bash
cd apps/web-app
npm install
npm run dev
```

## 📊 Testing Features

### 1. File Upload Testing
- Try uploading different Excel file formats (.xlsx, .xls)
- Test file size limits (try files > 100MB)
- Test invalid file formats (.csv, .txt)
- Test drag-and-drop vs. click-to-browse

### 2. Column Mapping Testing
- Upload a file with various column types
- Test auto-mapping suggestions
- Try manual drag-and-drop mapping
- Test data type validation

### 3. Progress Tracking Testing
- Start an import and watch real-time updates
- Test on mobile devices for responsive design
- Check WebSocket connection status
- View error logs and warnings

### 4. Dashboard Testing
- View import history
- Filter sessions by status
- Test export functionality
- Check responsive design on different screen sizes

## 🐛 Troubleshooting

### Services won't start
```bash
# Check Docker is running
docker info

# Check port availability
netstat -an | findstr "3000 8001 5432 6379 9000"

# Restart services
docker-compose down
docker-compose up --build -d
```

### Web app shows connection errors
```bash
# Check ETL service health
curl http://localhost:8001/health

# Check logs
docker-compose logs etl-service
```

### File upload fails
```bash
# Check MinIO is running
curl http://localhost:9000/minio/health/live

# Check MinIO logs
docker-compose logs minio
```

## 📝 API Endpoints

### File Upload
- `POST /api/v1/upload/file` - Upload Excel file
- `GET /api/v1/upload/files` - List uploaded files
- `DELETE /api/v1/upload/file/{file_id}` - Delete file

### Sessions
- `POST /api/v1/sessions` - Create import session
- `GET /api/v1/sessions/{session_id}` - Get session details
- `PUT /api/v1/sessions/{session_id}` - Update session

### WebSocket
- `WS /api/v1/websocket/ws` - Real-time updates
- `WS /api/v1/websocket/ws/session/{session_id}` - Session-specific updates

## 🔒 Security Notes

- Change default passwords in production
- Use HTTPS in production
- Configure proper CORS settings
- Set up authentication for production use

## 📄 License

This project is part of the Dynamic Reporting System and is intended for demonstration purposes.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

For issues and questions:
1. Check the troubleshooting section
2. Review Docker logs: `docker-compose logs -f`
3. Check service health endpoints
4. Verify port availability