# Design Document

## Overview

The Dynamic Reporting System is designed as a comprehensive business ecosystem consisting of 34 integrated applications built on a modern microservices architecture. The system follows Domain-Driven Design (DDD) principles, CQRS patterns, and event-driven architecture to create a scalable, maintainable platform that rivals enterprise solutions like Google Workspace, Microsoft 365, and Salesforce.

### Design Philosophy

The platform is designed with the following core principles:

1. **Microservices-First**: Each application is independently deployable while sharing common infrastructure
2. **Event-Driven**: All inter-service communication happens through events for loose coupling
3. **API-First**: Every feature is exposed through well-documented APIs
4. **Mobile-First**: Responsive design with native mobile app generation
5. **AI-Integrated**: Machine learning and AI capabilities embedded throughout
6. **Developer-Friendly**: Comprehensive documentation and learning resources
7. **Scalable by Design**: Horizontal scaling capabilities built into every component

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        WEB[Web Applications]
        MOBILE[Mobile Apps]
        API_CLIENTS[API Clients]
    end
    
    subgraph "API Gateway Layer"
        GATEWAY[Kong API Gateway]
        AUTH[Authentication Service]
        RATE_LIMIT[Rate Limiting]
    end
    
    subgraph "Application Services"
        ETL[ETL Service]
        REPORT[Report Service]
        UI_BUILDER[UI Builder Service]
        FORM[Form Service]
        PROJECT[Project Management]
        TASK[Task Management]
        CRM[CRM Service]
        ECOMMERCE[E-commerce Service]
        HR[HR Service]
        CONTENT[Content Management]
    end
    
    subgraph "Core Services"
        USER[User Service]
        NOTIFICATION[Notification Service]
        FILE[File Service]
        SEARCH[Search Service]
        ML[ML/AI Service]
        WORKFLOW[Workflow Engine]
    end
    
    subgraph "Data Layer"
        POSTGRES[(PostgreSQL)]
        MONGO[(MongoDB)]
        REDIS[(Redis)]
        ELASTIC[(Elasticsearch)]
        INFLUX[(InfluxDB)]
        MINIO[(MinIO)]
    end
    
    subgraph "Message Layer"
        KAFKA[Apache Kafka]
        EVENTS[Event Bus]
    end
    
    subgraph "Infrastructure"
        K8S[Kubernetes]
        PROMETHEUS[Monitoring]
        GRAFANA[Dashboards]
        JAEGER[Tracing]
    end
    
    WEB --> GATEWAY
    MOBILE --> GATEWAY
    API_CLIENTS --> GATEWAY
    
    GATEWAY --> AUTH
    GATEWAY --> ETL
    GATEWAY --> REPORT
    GATEWAY --> UI_BUILDER
    GATEWAY --> FORM
    GATEWAY --> PROJECT
    GATEWAY --> TASK
    GATEWAY --> CRM
    GATEWAY --> ECOMMERCE
    GATEWAY --> HR
    GATEWAY --> CONTENT
    
    ETL --> USER
    REPORT --> NOTIFICATION
    UI_BUILDER --> FILE
    FORM --> SEARCH
    PROJECT --> ML
    TASK --> WORKFLOW
    
    USER --> POSTGRES
    NOTIFICATION --> REDIS
    FILE --> MINIO
    SEARCH --> ELASTIC
    ML --> INFLUX
    WORKFLOW --> MONGO
    
    ETL --> KAFKA
    REPORT --> KAFKA
    UI_BUILDER --> KAFKA
    FORM --> KAFKA
    PROJECT --> KAFKA
    TASK --> KAFKA
    
    KAFKA --> EVENTS
    
    K8S --> PROMETHEUS
    PROMETHEUS --> GRAFANA
    K8S --> JAEGER
```

### Microservices Architecture Pattern

The system follows a microservices architecture with the following service categories:

#### 1. Application Services (Business Logic)
- **ETL Service**: Data import, transformation, and validation
- **Report Service**: Dynamic report generation and analytics
- **UI Builder Service**: Visual application building and template management
- **Form Service**: Dynamic form creation and data collection
- **Project Management Service**: Project planning and team collaboration
- **Task Management Service**: Personal productivity and task tracking
- **CRM Service**: Customer relationship management
- **E-commerce Service**: Online store and payment processing
- **HR Service**: Human resources and employee management
- **Content Service**: Content management and digital assets

#### 2. Core Services (Shared Infrastructure)
- **User Service**: Authentication, authorization, and user management
- **Notification Service**: Email, SMS, and push notifications
- **File Service**: File upload, storage, and management
- **Search Service**: Full-text search across all applications
- **ML/AI Service**: Machine learning models and predictions
- **Workflow Service**: Business process automation

#### 3. Data Services (Persistence Layer)
- **Database Service**: Multi-database connection management
- **Cache Service**: Redis-based caching and session management
- **Search Index Service**: Elasticsearch indexing and querying
- **Time Series Service**: InfluxDB for analytics and monitoring
- **File Storage Service**: MinIO for digital asset storage

### Event-Driven Architecture

The system uses Apache Kafka as the central event bus for all inter-service communication:

```mermaid
graph LR
    subgraph "Event Producers"
        ETL_P[ETL Service]
        USER_P[User Service]
        PROJECT_P[Project Service]
        FORM_P[Form Service]
    end
    
    subgraph "Apache Kafka"
        TOPIC1[user.events]
        TOPIC2[data.events]
        TOPIC3[project.events]
        TOPIC4[form.events]
        TOPIC5[notification.events]
    end
    
    subgraph "Event Consumers"
        NOTIFICATION_C[Notification Service]
        ANALYTICS_C[Analytics Service]
        SEARCH_C[Search Service]
        AUDIT_C[Audit Service]
    end
    
    ETL_P --> TOPIC2
    USER_P --> TOPIC1
    PROJECT_P --> TOPIC3
    FORM_P --> TOPIC4
    
    TOPIC1 --> NOTIFICATION_C
    TOPIC2 --> ANALYTICS_C
    TOPIC3 --> SEARCH_C
    TOPIC4 --> AUDIT_C
    TOPIC5 --> NOTIFICATION_C
```

### CQRS Implementation

The system implements Command Query Responsibility Segregation (CQRS) to separate read and write operations:

```mermaid
graph TB
    subgraph "Command Side (Write)"
        CMD_API[Command API]
        CMD_HANDLER[Command Handlers]
        WRITE_DB[(Write Database)]
        EVENT_STORE[(Event Store)]
    end
    
    subgraph "Query Side (Read)"
        QUERY_API[Query API]
        READ_MODEL[Read Models]
        READ_DB[(Read Database)]
        CACHE[(Cache)]
    end
    
    subgraph "Event Processing"
        EVENT_BUS[Event Bus]
        PROJECTIONS[Event Projections]
    end
    
    CMD_API --> CMD_HANDLER
    CMD_HANDLER --> WRITE_DB
    CMD_HANDLER --> EVENT_STORE
    EVENT_STORE --> EVENT_BUS
    EVENT_BUS --> PROJECTIONS
    PROJECTIONS --> READ_MODEL
    READ_MODEL --> READ_DB
    READ_DB --> CACHE
    CACHE --> QUERY_API
```

## Components and Interfaces

### Phase 1: ETL Data Import Tool (MVP Focus)

For the initial MVP, we focus on the ETL Data Import Tool with the following component design:

#### ETL Service Architecture

```mermaid
graph TB
    subgraph "ETL Service"
        subgraph "API Layer"
            UPLOAD_API[Upload API]
            MAPPING_API[Mapping API]
            IMPORT_API[Import API]
            STATUS_API[Status API]
        end
        
        subgraph "Business Logic Layer"
            FILE_PROCESSOR[File Processor]
            COLUMN_MAPPER[Column Mapper]
            DATA_VALIDATOR[Data Validator]
            BATCH_IMPORTER[Batch Importer]
            PROGRESS_TRACKER[Progress Tracker]
        end
        
        subgraph "Data Access Layer"
            SESSION_REPO[Session Repository]
            AUDIT_REPO[Audit Repository]
            DB_CONNECTOR[Database Connector]
        end
        
        subgraph "External Integrations"
            KAFKA_PRODUCER[Kafka Producer]
            REDIS_CLIENT[Redis Client]
            FILE_STORAGE[File Storage]
        end
    end
    
    UPLOAD_API --> FILE_PROCESSOR
    MAPPING_API --> COLUMN_MAPPER
    IMPORT_API --> DATA_VALIDATOR
    STATUS_API --> PROGRESS_TRACKER
    
    FILE_PROCESSOR --> SESSION_REPO
    COLUMN_MAPPER --> DB_CONNECTOR
    DATA_VALIDATOR --> BATCH_IMPORTER
    BATCH_IMPORTER --> AUDIT_REPO
    
    PROGRESS_TRACKER --> REDIS_CLIENT
    BATCH_IMPORTER --> KAFKA_PRODUCER
    FILE_PROCESSOR --> FILE_STORAGE
```

#### Core Components

##### 1. File Upload Component
```typescript
interface FileUploadComponent {
  // Props
  acceptedFormats: string[];
  maxFileSize: number;
  onUpload: (file: File) => Promise<UploadResponse>;
  onProgress: (progress: number) => void;
  
  // State
  uploadProgress: number;
  isUploading: boolean;
  error: string | null;
  
  // Methods
  validateFile(file: File): ValidationResult;
  uploadFile(file: File): Promise<UploadResponse>;
  cancelUpload(): void;
}
```

##### 2. Column Mapping Component
```typescript
interface ColumnMappingComponent {
  // Props
  excelColumns: ExcelColumn[];
  databaseFields: DatabaseField[];
  sampleData: any[][];
  onMappingChange: (mapping: ColumnMapping[]) => void;
  
  // State
  mappings: ColumnMapping[];
  previewData: any[][];
  validationErrors: ValidationError[];
  
  // Methods
  autoMapColumns(): ColumnMapping[];
  validateMapping(mapping: ColumnMapping[]): ValidationError[];
  previewImport(mapping: ColumnMapping[]): any[][];
}
```

##### 3. Import Progress Component
```typescript
interface ImportProgressComponent {
  // Props
  sessionId: string;
  onComplete: (result: ImportResult) => void;
  onError: (error: ImportError) => void;
  
  // State
  progress: ImportProgress;
  isImporting: boolean;
  errors: ImportError[];
  
  // Methods
  startImport(): void;
  pauseImport(): void;
  cancelImport(): void;
  retryFailedRows(): void;
}
```

### API Design

#### RESTful API Endpoints

##### File Upload API
```
POST /api/v1/etl/upload
Content-Type: multipart/form-data

Request:
- file: Excel file (.xlsx)
- metadata: { name, description, tags }

Response:
{
  "sessionId": "uuid",
  "fileName": "data.xlsx",
  "fileSize": 1024000,
  "columns": [
    {
      "name": "Name",
      "type": "string",
      "sampleValues": ["John", "Jane", "Bob"]
    }
  ],
  "rowCount": 1000,
  "previewData": [...]
}
```

##### Column Mapping API
```
POST /api/v1/etl/sessions/{sessionId}/mapping
Content-Type: application/json

Request:
{
  "mappings": [
    {
      "excelColumn": "Name",
      "databaseField": "full_name",
      "dataType": "string",
      "required": true,
      "transformation": "trim"
    }
  ],
  "tableName": "customers",
  "importMode": "create_new"
}

Response:
{
  "mappingId": "uuid",
  "validationResult": {
    "isValid": true,
    "errors": [],
    "warnings": []
  },
  "estimatedRows": 1000
}
```

##### Import Execution API
```
POST /api/v1/etl/sessions/{sessionId}/import
Content-Type: application/json

Request:
{
  "mappingId": "uuid",
  "batchSize": 100,
  "validateOnly": false
}

Response:
{
  "importId": "uuid",
  "status": "started",
  "estimatedDuration": "2 minutes"
}
```

##### Progress Tracking API
```
GET /api/v1/etl/imports/{importId}/progress

Response:
{
  "importId": "uuid",
  "status": "in_progress",
  "progress": {
    "totalRows": 1000,
    "processedRows": 450,
    "successfulRows": 440,
    "failedRows": 10,
    "percentage": 45.0
  },
  "errors": [
    {
      "row": 15,
      "column": "email",
      "error": "Invalid email format",
      "value": "invalid-email"
    }
  ],
  "estimatedTimeRemaining": "1 minute 30 seconds"
}
```

#### WebSocket API for Real-time Updates

```typescript
// WebSocket connection for real-time progress updates
interface ProgressWebSocket {
  // Events
  onConnect: () => void;
  onProgress: (progress: ImportProgress) => void;
  onError: (error: ImportError) => void;
  onComplete: (result: ImportResult) => void;
  onDisconnect: () => void;
  
  // Methods
  subscribe(importId: string): void;
  unsubscribe(importId: string): void;
  disconnect(): void;
}

// Usage
const ws = new WebSocket('ws://api.example.com/etl/progress');
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  switch (data.type) {
    case 'progress':
      updateProgressBar(data.progress);
      break;
    case 'error':
      showError(data.error);
      break;
    case 'complete':
      showSuccess(data.result);
      break;
  }
};
```

## Data Models

### Core Data Models for ETL Service

#### Import Session Model
```sql
CREATE TABLE import_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    file_name VARCHAR(255) NOT NULL,
    file_size BIGINT NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    original_columns JSONB NOT NULL,
    row_count INTEGER NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'uploaded',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_status CHECK (status IN ('uploaded', 'mapped', 'importing', 'completed', 'failed', 'cancelled'))
);

CREATE INDEX idx_import_sessions_user_id ON import_sessions(user_id);
CREATE INDEX idx_import_sessions_status ON import_sessions(status);
CREATE INDEX idx_import_sessions_created_at ON import_sessions(created_at);
```

#### Column Mapping Model
```sql
CREATE TABLE column_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES import_sessions(id) ON DELETE CASCADE,
    excel_column VARCHAR(255) NOT NULL,
    database_field VARCHAR(255) NOT NULL,
    data_type VARCHAR(50) NOT NULL,
    is_required BOOLEAN DEFAULT FALSE,
    transformation_rules JSONB,
    validation_rules JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(session_id, excel_column),
    CONSTRAINT valid_data_type CHECK (data_type IN ('string', 'integer', 'decimal', 'boolean', 'date', 'datetime', 'email', 'url'))
);

CREATE INDEX idx_column_mappings_session_id ON column_mappings(session_id);
```

#### Import Execution Model
```sql
CREATE TABLE import_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES import_sessions(id) ON DELETE CASCADE,
    mapping_id UUID NOT NULL,
    table_name VARCHAR(255) NOT NULL,
    import_mode VARCHAR(50) NOT NULL,
    batch_size INTEGER DEFAULT 100,
    total_rows INTEGER NOT NULL,
    processed_rows INTEGER DEFAULT 0,
    successful_rows INTEGER DEFAULT 0,
    failed_rows INTEGER DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    error_summary JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_import_mode CHECK (import_mode IN ('create_new', 'append', 'replace')),
    CONSTRAINT valid_status CHECK (status IN ('pending', 'running', 'paused', 'completed', 'failed', 'cancelled'))
);

CREATE INDEX idx_import_executions_session_id ON import_executions(session_id);
CREATE INDEX idx_import_executions_status ON import_executions(status);
```

#### Import Errors Model
```sql
CREATE TABLE import_errors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    execution_id UUID NOT NULL REFERENCES import_executions(id) ON DELETE CASCADE,
    row_number INTEGER NOT NULL,
    column_name VARCHAR(255),
    error_type VARCHAR(100) NOT NULL,
    error_message TEXT NOT NULL,
    original_value TEXT,
    suggested_fix TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_error_type CHECK (error_type IN ('validation_error', 'type_conversion_error', 'constraint_violation', 'duplicate_key', 'foreign_key_violation'))
);

CREATE INDEX idx_import_errors_execution_id ON import_errors(execution_id);
CREATE INDEX idx_import_errors_row_number ON import_errors(row_number);
```

#### Audit Log Model
```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id UUID,
    table_name VARCHAR(255),
    status VARCHAR(50) NOT NULL,
    details JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_action CHECK (action IN ('upload', 'map_columns', 'start_import', 'pause_import', 'cancel_import', 'complete_import')),
    CONSTRAINT valid_status CHECK (status IN ('success', 'failure', 'warning'))
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_audit_logs_resource_type ON audit_logs(resource_type);
```

### Domain Models (TypeScript)

#### Import Session Domain Model
```typescript
export class ImportSession {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly fileName: string,
    public readonly fileSize: number,
    public readonly filePath: string,
    public readonly originalColumns: ExcelColumn[],
    public readonly rowCount: number,
    public status: ImportSessionStatus,
    public readonly createdAt: Date,
    public updatedAt: Date
  ) {}
  
  public canStartMapping(): boolean {
    return this.status === ImportSessionStatus.UPLOADED;
  }
  
  public canStartImport(): boolean {
    return this.status === ImportSessionStatus.MAPPED;
  }
  
  public updateStatus(newStatus: ImportSessionStatus): void {
    this.status = newStatus;
    this.updatedAt = new Date();
  }
  
  public getPreviewData(limit: number = 5): any[][] {
    // Implementation to read and return preview data
  }
}

export enum ImportSessionStatus {
  UPLOADED = 'uploaded',
  MAPPED = 'mapped',
  IMPORTING = 'importing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

export interface ExcelColumn {
  name: string;
  type: string;
  sampleValues: any[];
  nullCount: number;
  uniqueCount: number;
}
```

#### Column Mapping Domain Model
```typescript
export class ColumnMapping {
  constructor(
    public readonly id: string,
    public readonly sessionId: string,
    public readonly excelColumn: string,
    public readonly databaseField: string,
    public readonly dataType: DataType,
    public readonly isRequired: boolean,
    public readonly transformationRules: TransformationRule[],
    public readonly validationRules: ValidationRule[]
  ) {}
  
  public validate(value: any): ValidationResult {
    const errors: string[] = [];
    
    // Required field validation
    if (this.isRequired && (value === null || value === undefined || value === '')) {
      errors.push('Field is required');
    }
    
    // Data type validation
    if (!this.validateDataType(value)) {
      errors.push(`Invalid ${this.dataType} format`);
    }
    
    // Custom validation rules
    for (const rule of this.validationRules) {
      const result = rule.validate(value);
      if (!result.isValid) {
        errors.push(result.message);
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      transformedValue: this.applyTransformations(value)
    };
  }
  
  private validateDataType(value: any): boolean {
    switch (this.dataType) {
      case DataType.STRING:
        return typeof value === 'string';
      case DataType.INTEGER:
        return Number.isInteger(Number(value));
      case DataType.DECIMAL:
        return !isNaN(Number(value));
      case DataType.BOOLEAN:
        return typeof value === 'boolean' || ['true', 'false', '1', '0'].includes(String(value).toLowerCase());
      case DataType.DATE:
        return !isNaN(Date.parse(value));
      case DataType.EMAIL:
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      default:
        return true;
    }
  }
  
  private applyTransformations(value: any): any {
    let transformedValue = value;
    
    for (const rule of this.transformationRules) {
      transformedValue = rule.transform(transformedValue);
    }
    
    return transformedValue;
  }
}

export enum DataType {
  STRING = 'string',
  INTEGER = 'integer',
  DECIMAL = 'decimal',
  BOOLEAN = 'boolean',
  DATE = 'date',
  DATETIME = 'datetime',
  EMAIL = 'email',
  URL = 'url'
}

export interface TransformationRule {
  type: string;
  parameters: Record<string, any>;
  transform(value: any): any;
}

export interface ValidationRule {
  type: string;
  parameters: Record<string, any>;
  validate(value: any): ValidationResult;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  transformedValue?: any;
}
```

#### Import Execution Domain Model
```typescript
export class ImportExecution {
  constructor(
    public readonly id: string,
    public readonly sessionId: string,
    public readonly mappingId: string,
    public readonly tableName: string,
    public readonly importMode: ImportMode,
    public readonly batchSize: number,
    public readonly totalRows: number,
    public processedRows: number = 0,
    public successfulRows: number = 0,
    public failedRows: number = 0,
    public status: ImportExecutionStatus = ImportExecutionStatus.PENDING,
    public startedAt?: Date,
    public completedAt?: Date,
    public errorSummary?: ErrorSummary
  ) {}
  
  public start(): void {
    this.status = ImportExecutionStatus.RUNNING;
    this.startedAt = new Date();
  }
  
  public pause(): void {
    if (this.status === ImportExecutionStatus.RUNNING) {
      this.status = ImportExecutionStatus.PAUSED;
    }
  }
  
  public resume(): void {
    if (this.status === ImportExecutionStatus.PAUSED) {
      this.status = ImportExecutionStatus.RUNNING;
    }
  }
  
  public complete(): void {
    this.status = ImportExecutionStatus.COMPLETED;
    this.completedAt = new Date();
  }
  
  public fail(errorSummary: ErrorSummary): void {
    this.status = ImportExecutionStatus.FAILED;
    this.completedAt = new Date();
    this.errorSummary = errorSummary;
  }
  
  public updateProgress(processed: number, successful: number, failed: number): void {
    this.processedRows = processed;
    this.successfulRows = successful;
    this.failedRows = failed;
  }
  
  public getProgressPercentage(): number {
    return (this.processedRows / this.totalRows) * 100;
  }
  
  public getEstimatedTimeRemaining(): number {
    if (this.processedRows === 0 || !this.startedAt) {
      return 0;
    }
    
    const elapsedTime = Date.now() - this.startedAt.getTime();
    const averageTimePerRow = elapsedTime / this.processedRows;
    const remainingRows = this.totalRows - this.processedRows;
    
    return remainingRows * averageTimePerRow;
  }
}

export enum ImportMode {
  CREATE_NEW = 'create_new',
  APPEND = 'append',
  REPLACE = 'replace'
}

export enum ImportExecutionStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

export interface ErrorSummary {
  totalErrors: number;
  errorsByType: Record<string, number>;
  criticalErrors: ImportError[];
  recoverableErrors: number;
}

export interface ImportError {
  rowNumber: number;
  columnName?: string;
  errorType: string;
  errorMessage: string;
  originalValue?: any;
  suggestedFix?: string;
}
```

This design provides a solid foundation for the Phase 1 ETL tool while maintaining the architecture needed to support the full ecosystem of 34 applications. The modular design ensures that each component can be developed, tested, and deployed independently while integrating seamlessly with the broader platform.
## Erro
r Handling

### Error Handling Strategy

The system implements a comprehensive error handling strategy across all layers:

#### 1. Client-Side Error Handling

```typescript
// Global Error Boundary for React Applications
export class GlobalErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }
  
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({ errorInfo });
    
    // Log error to monitoring service
    ErrorReportingService.reportError({
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      userId: getCurrentUser()?.id,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent
    });
  }
  
  render() {
    if (this.state.hasError) {
      return (
        <ErrorFallback 
          error={this.state.error}
          onRetry={() => this.setState({ hasError: false, error: null })}
        />
      );
    }
    
    return this.props.children;
  }
}

// API Error Handling
export class ApiErrorHandler {
  static handleError(error: AxiosError): never {
    const errorResponse = error.response?.data as ApiErrorResponse;
    
    switch (error.response?.status) {
      case 400:
        throw new ValidationError(errorResponse.message, errorResponse.details);
      case 401:
        AuthService.logout();
        throw new AuthenticationError('Session expired');
      case 403:
        throw new AuthorizationError('Access denied');
      case 404:
        throw new NotFoundError('Resource not found');
      case 429:
        throw new RateLimitError('Too many requests');
      case 500:
        throw new ServerError('Internal server error');
      default:
        throw new NetworkError('Network error occurred');
    }
  }
}
```

#### 2. Server-Side Error Handling

```python
# FastAPI Global Exception Handler
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
import logging
import traceback
from typing import Union

app = FastAPI()

# Custom Exception Classes
class BusinessLogicError(Exception):
    def __init__(self, message: str, error_code: str = None, details: dict = None):
        self.message = message
        self.error_code = error_code
        self.details = details or {}
        super().__init__(self.message)

class ValidationError(BusinessLogicError):
    pass

class ResourceNotFoundError(BusinessLogicError):
    pass

class AuthorizationError(BusinessLogicError):
    pass

# Global Exception Handlers
@app.exception_handler(ValidationError)
async def validation_error_handler(request: Request, exc: ValidationError):
    return JSONResponse(
        status_code=400,
        content={
            "error": "validation_error",
            "message": exc.message,
            "error_code": exc.error_code,
            "details": exc.details,
            "timestamp": datetime.utcnow().isoformat(),
            "path": str(request.url)
        }
    )

@app.exception_handler(ResourceNotFoundError)
async def not_found_error_handler(request: Request, exc: ResourceNotFoundError):
    return JSONResponse(
        status_code=404,
        content={
            "error": "resource_not_found",
            "message": exc.message,
            "error_code": exc.error_code,
            "timestamp": datetime.utcnow().isoformat(),
            "path": str(request.url)
        }
    )

@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    # Log the full exception for debugging
    logger.error(f"Unhandled exception: {str(exc)}", extra={
        "traceback": traceback.format_exc(),
        "request_url": str(request.url),
        "request_method": request.method,
        "user_id": getattr(request.state, 'user_id', None)
    })
    
    return JSONResponse(
        status_code=500,
        content={
            "error": "internal_server_error",
            "message": "An unexpected error occurred",
            "error_code": "INTERNAL_ERROR",
            "timestamp": datetime.utcnow().isoformat(),
            "request_id": getattr(request.state, 'request_id', None)
        }
    )

# ETL-Specific Error Handling
class ETLErrorHandler:
    @staticmethod
    def handle_file_upload_error(error: Exception, file_info: dict) -> dict:
        if isinstance(error, FileTooLargeError):
            return {
                "error_type": "file_too_large",
                "message": f"File size {file_info['size']} exceeds maximum allowed size",
                "max_size": settings.MAX_FILE_SIZE,
                "suggested_action": "Please reduce file size or split into smaller files"
            }
        elif isinstance(error, UnsupportedFileFormatError):
            return {
                "error_type": "unsupported_format",
                "message": f"File format {file_info['extension']} is not supported",
                "supported_formats": [".xlsx", ".xls", ".csv"],
                "suggested_action": "Please convert file to Excel format"
            }
        elif isinstance(error, CorruptedFileError):
            return {
                "error_type": "corrupted_file",
                "message": "File appears to be corrupted or damaged",
                "suggested_action": "Please try uploading the file again or use a different file"
            }
        else:
            return {
                "error_type": "upload_error",
                "message": "Failed to upload file",
                "suggested_action": "Please try again or contact support"
            }
    
    @staticmethod
    def handle_import_error(error: Exception, context: dict) -> dict:
        if isinstance(error, DatabaseConnectionError):
            return {
                "error_type": "database_connection",
                "message": "Unable to connect to database",
                "suggested_action": "Please check database configuration and try again",
                "retry_after": 30
            }
        elif isinstance(error, DataValidationError):
            return {
                "error_type": "data_validation",
                "message": "Data validation failed",
                "failed_rows": error.failed_rows,
                "validation_errors": error.validation_errors,
                "suggested_action": "Please fix data issues and retry import"
            }
        elif isinstance(error, TableCreationError):
            return {
                "error_type": "table_creation",
                "message": "Failed to create database table",
                "table_name": context.get("table_name"),
                "suggested_action": "Please check table name and permissions"
            }
        else:
            return {
                "error_type": "import_error",
                "message": "Import process failed",
                "suggested_action": "Please try again or contact support"
            }
```

#### 3. Database Error Handling

```python
# Database Error Handling with Retry Logic
import asyncio
from functools import wraps
from typing import Callable, Any
import asyncpg
from sqlalchemy.exc import SQLAlchemyError, IntegrityError, OperationalError

class DatabaseErrorHandler:
    @staticmethod
    def with_retry(max_retries: int = 3, delay: float = 1.0):
        def decorator(func: Callable) -> Callable:
            @wraps(func)
            async def wrapper(*args, **kwargs) -> Any:
                last_exception = None
                
                for attempt in range(max_retries + 1):
                    try:
                        return await func(*args, **kwargs)
                    except (OperationalError, asyncpg.ConnectionDoesNotExistError) as e:
                        last_exception = e
                        if attempt < max_retries:
                            await asyncio.sleep(delay * (2 ** attempt))  # Exponential backoff
                            continue
                        else:
                            raise DatabaseConnectionError(
                                f"Database operation failed after {max_retries} retries"
                            ) from e
                    except IntegrityError as e:
                        # Don't retry integrity errors
                        raise DataIntegrityError(
                            "Data integrity constraint violation",
                            details={"constraint": str(e)}
                        ) from e
                    except SQLAlchemyError as e:
                        # Don't retry other SQL errors
                        raise DatabaseOperationError(
                            "Database operation failed",
                            details={"error": str(e)}
                        ) from e
                
                raise last_exception
            
            return wrapper
        return decorator
    
    @staticmethod
    def handle_transaction_error(error: Exception, operation: str) -> dict:
        if isinstance(error, IntegrityError):
            return {
                "error_type": "integrity_violation",
                "message": "Data integrity constraint violated",
                "operation": operation,
                "suggested_action": "Please check data for duplicates or invalid references"
            }
        elif isinstance(error, OperationalError):
            return {
                "error_type": "database_operational",
                "message": "Database operation failed",
                "operation": operation,
                "suggested_action": "Please try again or contact administrator"
            }
        else:
            return {
                "error_type": "database_error",
                "message": "Database error occurred",
                "operation": operation,
                "suggested_action": "Please try again"
            }
```

#### 4. Circuit Breaker Pattern

```python
# Circuit Breaker for External Service Calls
import time
from enum import Enum
from typing import Callable, Any
import asyncio

class CircuitState(Enum):
    CLOSED = "closed"
    OPEN = "open"
    HALF_OPEN = "half_open"

class CircuitBreaker:
    def __init__(
        self,
        failure_threshold: int = 5,
        recovery_timeout: int = 60,
        expected_exception: type = Exception
    ):
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self.expected_exception = expected_exception
        
        self.failure_count = 0
        self.last_failure_time = None
        self.state = CircuitState.CLOSED
    
    async def call(self, func: Callable, *args, **kwargs) -> Any:
        if self.state == CircuitState.OPEN:
            if self._should_attempt_reset():
                self.state = CircuitState.HALF_OPEN
            else:
                raise CircuitBreakerOpenError("Circuit breaker is open")
        
        try:
            result = await func(*args, **kwargs)
            self._on_success()
            return result
        except self.expected_exception as e:
            self._on_failure()
            raise e
    
    def _should_attempt_reset(self) -> bool:
        return (
            self.last_failure_time and
            time.time() - self.last_failure_time >= self.recovery_timeout
        )
    
    def _on_success(self):
        self.failure_count = 0
        self.state = CircuitState.CLOSED
    
    def _on_failure(self):
        self.failure_count += 1
        self.last_failure_time = time.time()
        
        if self.failure_count >= self.failure_threshold:
            self.state = CircuitState.OPEN

# Usage in ETL Service
class ETLService:
    def __init__(self):
        self.db_circuit_breaker = CircuitBreaker(
            failure_threshold=3,
            recovery_timeout=30,
            expected_exception=DatabaseConnectionError
        )
        self.file_storage_circuit_breaker = CircuitBreaker(
            failure_threshold=5,
            recovery_timeout=60,
            expected_exception=FileStorageError
        )
    
    async def import_data(self, session_id: str, mapping_id: str):
        try:
            # Database operations with circuit breaker
            await self.db_circuit_breaker.call(
                self._execute_database_import,
                session_id,
                mapping_id
            )
        except CircuitBreakerOpenError:
            raise ServiceUnavailableError(
                "Database service is temporarily unavailable"
            )
        except DatabaseConnectionError:
            raise ImportError(
                "Failed to connect to database during import"
            )
```

### Error Recovery Strategies

#### 1. Automatic Retry with Exponential Backoff

```python
class RetryStrategy:
    @staticmethod
    async def with_exponential_backoff(
        func: Callable,
        max_retries: int = 3,
        base_delay: float = 1.0,
        max_delay: float = 60.0,
        backoff_factor: float = 2.0
    ):
        for attempt in range(max_retries + 1):
            try:
                return await func()
            except Exception as e:
                if attempt == max_retries:
                    raise e
                
                delay = min(base_delay * (backoff_factor ** attempt), max_delay)
                await asyncio.sleep(delay)
```

#### 2. Graceful Degradation

```python
class GracefulDegradation:
    @staticmethod
    async def with_fallback(primary_func: Callable, fallback_func: Callable):
        try:
            return await primary_func()
        except Exception as e:
            logger.warning(f"Primary function failed: {e}, using fallback")
            return await fallback_func()
    
    @staticmethod
    async def with_cached_response(func: Callable, cache_key: str, ttl: int = 300):
        try:
            return await func()
        except Exception as e:
            cached_result = await cache.get(cache_key)
            if cached_result:
                logger.warning(f"Function failed: {e}, returning cached result")
                return cached_result
            raise e
```

## Testing Strategy

### Testing Pyramid

The testing strategy follows the testing pyramid approach with comprehensive coverage at all levels:

```mermaid
graph TB
    subgraph "Testing Pyramid"
        E2E[End-to-End Tests<br/>10%]
        INTEGRATION[Integration Tests<br/>20%]
        UNIT[Unit Tests<br/>70%]
    end
    
    subgraph "Test Types"
        UNIT_TYPES[Unit Tests<br/>• Component Tests<br/>• Service Tests<br/>• Repository Tests<br/>• Domain Logic Tests]
        INTEGRATION_TYPES[Integration Tests<br/>• API Tests<br/>• Database Tests<br/>• Message Queue Tests<br/>• External Service Tests]
        E2E_TYPES[End-to-End Tests<br/>• User Journey Tests<br/>• Cross-Service Tests<br/>• Performance Tests<br/>• Security Tests]
    end
    
    E2E --> E2E_TYPES
    INTEGRATION --> INTEGRATION_TYPES
    UNIT --> UNIT_TYPES
```

#### 1. Unit Testing

##### Frontend Unit Tests (Jest + React Testing Library)

```typescript
// Component Unit Test Example
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FileUploadComponent } from '../FileUploadComponent';
import { ETLService } from '../../services/ETLService';

// Mock the ETL service
jest.mock('../../services/ETLService');
const mockETLService = ETLService as jest.Mocked<typeof ETLService>;

describe('FileUploadComponent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  
  it('should render upload area with correct text', () => {
    render(<FileUploadComponent onUpload={jest.fn()} />);
    
    expect(screen.getByText('Drag and drop your Excel file here')).toBeInTheDocument();
    expect(screen.getByText('or click to browse')).toBeInTheDocument();
  });
  
  it('should validate file format before upload', async () => {
    const onUpload = jest.fn();
    render(<FileUploadComponent onUpload={onUpload} />);
    
    const fileInput = screen.getByLabelText('file-input');
    const invalidFile = new File(['content'], 'test.txt', { type: 'text/plain' });
    
    fireEvent.change(fileInput, { target: { files: [invalidFile] } });
    
    await waitFor(() => {
      expect(screen.getByText('Invalid file format. Please upload an Excel file.')).toBeInTheDocument();
    });
    
    expect(onUpload).not.toHaveBeenCalled();
  });
  
  it('should upload valid Excel file', async () => {
    const onUpload = jest.fn();
    const mockResponse = { sessionId: 'test-session-id', fileName: 'test.xlsx' };
    mockETLService.uploadFile.mockResolvedValue(mockResponse);
    
    render(<FileUploadComponent onUpload={onUpload} />);
    
    const fileInput = screen.getByLabelText('file-input');
    const validFile = new File(['content'], 'test.xlsx', { 
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
    });
    
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    
    await waitFor(() => {
      expect(mockETLService.uploadFile).toHaveBeenCalledWith(validFile);
      expect(onUpload).toHaveBeenCalledWith(mockResponse);
    });
  });
  
  it('should show progress during upload', async () => {
    const onUpload = jest.fn();
    let progressCallback: (progress: number) => void;
    
    mockETLService.uploadFile.mockImplementation((file, onProgress) => {
      progressCallback = onProgress;
      return new Promise(resolve => {
        setTimeout(() => {
          progressCallback(50);
          setTimeout(() => {
            progressCallback(100);
            resolve({ sessionId: 'test-session-id', fileName: 'test.xlsx' });
          }, 100);
        }, 100);
      });
    });
    
    render(<FileUploadComponent onUpload={onUpload} />);
    
    const fileInput = screen.getByLabelText('file-input');
    const validFile = new File(['content'], 'test.xlsx', { 
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
    });
    
    fireEvent.change(fileInput, { target: { files: [validFile] } });
    
    await waitFor(() => {
      expect(screen.getByText('Uploading... 50%')).toBeInTheDocument();
    });
    
    await waitFor(() => {
      expect(screen.getByText('Upload complete!')).toBeInTheDocument();
    });
  });
});

// Service Unit Test Example
import { ETLService } from '../ETLService';
import { ApiClient } from '../ApiClient';
import { FileValidationError } from '../errors';

jest.mock('../ApiClient');
const mockApiClient = ApiClient as jest.Mocked<typeof ApiClient>;

describe('ETLService', () => {
  let etlService: ETLService;
  
  beforeEach(() => {
    etlService = new ETLService();
    jest.clearAllMocks();
  });
  
  describe('uploadFile', () => {
    it('should validate file before upload', async () => {
      const invalidFile = new File(['content'], 'test.txt', { type: 'text/plain' });
      
      await expect(etlService.uploadFile(invalidFile)).rejects.toThrow(FileValidationError);
    });
    
    it('should upload valid file and return session info', async () => {
      const validFile = new File(['content'], 'test.xlsx', { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      
      const mockResponse = {
        sessionId: 'test-session-id',
        fileName: 'test.xlsx',
        columns: [{ name: 'Name', type: 'string' }],
        rowCount: 100
      };
      
      mockApiClient.post.mockResolvedValue({ data: mockResponse });
      
      const result = await etlService.uploadFile(validFile);
      
      expect(mockApiClient.post).toHaveBeenCalledWith('/api/v1/etl/upload', expect.any(FormData));
      expect(result).toEqual(mockResponse);
    });
    
    it('should handle upload progress callback', async () => {
      const validFile = new File(['content'], 'test.xlsx', { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      
      const progressCallback = jest.fn();
      const mockResponse = { sessionId: 'test-session-id' };
      
      mockApiClient.post.mockImplementation((url, data, config) => {
        // Simulate progress updates
        config.onUploadProgress({ loaded: 50, total: 100 });
        config.onUploadProgress({ loaded: 100, total: 100 });
        return Promise.resolve({ data: mockResponse });
      });
      
      await etlService.uploadFile(validFile, progressCallback);
      
      expect(progressCallback).toHaveBeenCalledWith(50);
      expect(progressCallback).toHaveBeenCalledWith(100);
    });
  });
});
```

##### Backend Unit Tests (Pytest)

```python
# Service Unit Test Example
import pytest
from unittest.mock import Mock, AsyncMock, patch
from src.services.etl_service import ETLService
from src.models.import_session import ImportSession
from src.exceptions import FileValidationError, DatabaseError

class TestETLService:
    @pytest.fixture
    def etl_service(self):
        return ETLService()
    
    @pytest.fixture
    def mock_file_processor(self):
        with patch('src.services.etl_service.FileProcessor') as mock:
            yield mock
    
    @pytest.fixture
    def mock_session_repository(self):
        with patch('src.services.etl_service.SessionRepository') as mock:
            yield mock
    
    @pytest.mark.asyncio
    async def test_create_import_session_success(
        self, 
        etl_service, 
        mock_file_processor, 
        mock_session_repository
    ):
        # Arrange
        file_data = b"test excel content"
        file_name = "test.xlsx"
        user_id = "user-123"
        
        mock_file_processor.return_value.process_file.return_value = {
            'columns': [{'name': 'Name', 'type': 'string'}],
            'row_count': 100,
            'file_path': '/tmp/test.xlsx'
        }
        
        mock_session = ImportSession(
            id="session-123",
            user_id=user_id,
            file_name=file_name,
            file_size=len(file_data),
            file_path='/tmp/test.xlsx',
            original_columns=[{'name': 'Name', 'type': 'string'}],
            row_count=100,
            status='uploaded'
        )
        
        mock_session_repository.return_value.create.return_value = mock_session
        
        # Act
        result = await etl_service.create_import_session(file_data, file_name, user_id)
        
        # Assert
        assert result.id == "session-123"
        assert result.file_name == file_name
        assert result.user_id == user_id
        assert result.row_count == 100
        
        mock_file_processor.return_value.process_file.assert_called_once_with(
            file_data, file_name
        )
        mock_session_repository.return_value.create.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_create_import_session_invalid_file(
        self, 
        etl_service, 
        mock_file_processor
    ):
        # Arrange
        file_data = b"invalid content"
        file_name = "test.txt"
        user_id = "user-123"
        
        mock_file_processor.return_value.process_file.side_effect = FileValidationError(
            "Invalid file format"
        )
        
        # Act & Assert
        with pytest.raises(FileValidationError, match="Invalid file format"):
            await etl_service.create_import_session(file_data, file_name, user_id)
    
    @pytest.mark.asyncio
    async def test_execute_import_success(
        self, 
        etl_service, 
        mock_session_repository
    ):
        # Arrange
        session_id = "session-123"
        mapping_id = "mapping-123"
        
        mock_session = Mock()
        mock_session.can_start_import.return_value = True
        mock_session_repository.return_value.get_by_id.return_value = mock_session
        
        with patch.object(etl_service, '_process_import_batches') as mock_process:
            mock_process.return_value = {
                'total_rows': 100,
                'successful_rows': 95,
                'failed_rows': 5
            }
            
            # Act
            result = await etl_service.execute_import(session_id, mapping_id)
            
            # Assert
            assert result['successful_rows'] == 95
            assert result['failed_rows'] == 5
            mock_process.assert_called_once_with(mock_session, mapping_id)
    
    @pytest.mark.asyncio
    async def test_execute_import_session_not_ready(
        self, 
        etl_service, 
        mock_session_repository
    ):
        # Arrange
        session_id = "session-123"
        mapping_id = "mapping-123"
        
        mock_session = Mock()
        mock_session.can_start_import.return_value = False
        mock_session_repository.return_value.get_by_id.return_value = mock_session
        
        # Act & Assert
        with pytest.raises(ValueError, match="Session is not ready for import"):
            await etl_service.execute_import(session_id, mapping_id)

# Repository Unit Test Example
import pytest
from unittest.mock import AsyncMock, Mock
from src.repositories.session_repository import SessionRepository
from src.models.import_session import ImportSession, ImportSessionStatus

class TestSessionRepository:
    @pytest.fixture
    def mock_db_connection(self):
        return AsyncMock()
    
    @pytest.fixture
    def session_repository(self, mock_db_connection):
        return SessionRepository(mock_db_connection)
    
    @pytest.mark.asyncio
    async def test_create_session(self, session_repository, mock_db_connection):
        # Arrange
        session_data = {
            'user_id': 'user-123',
            'file_name': 'test.xlsx',
            'file_size': 1024,
            'file_path': '/tmp/test.xlsx',
            'original_columns': [{'name': 'Name', 'type': 'string'}],
            'row_count': 100
        }
        
        mock_db_connection.execute.return_value = Mock(scalar=Mock(return_value='session-123'))
        
        # Act
        result = await session_repository.create(session_data)
        
        # Assert
        assert isinstance(result, ImportSession)
        assert result.id == 'session-123'
        assert result.user_id == 'user-123'
        assert result.file_name == 'test.xlsx'
        assert result.status == ImportSessionStatus.UPLOADED
        
        mock_db_connection.execute.assert_called_once()
    
    @pytest.mark.asyncio
    async def test_get_by_id_existing(self, session_repository, mock_db_connection):
        # Arrange
        session_id = 'session-123'
        mock_row = Mock()
        mock_row.id = session_id
        mock_row.user_id = 'user-123'
        mock_row.file_name = 'test.xlsx'
        mock_row.status = 'uploaded'
        
        mock_db_connection.execute.return_value = Mock(fetchone=Mock(return_value=mock_row))
        
        # Act
        result = await session_repository.get_by_id(session_id)
        
        # Assert
        assert result is not None
        assert result.id == session_id
        assert result.user_id == 'user-123'
    
    @pytest.mark.asyncio
    async def test_get_by_id_not_found(self, session_repository, mock_db_connection):
        # Arrange
        session_id = 'nonexistent-session'
        mock_db_connection.execute.return_value = Mock(fetchone=Mock(return_value=None))
        
        # Act
        result = await session_repository.get_by_id(session_id)
        
        # Assert
        assert result is None
    
    @pytest.mark.asyncio
    async def test_update_status(self, session_repository, mock_db_connection):
        # Arrange
        session_id = 'session-123'
        new_status = ImportSessionStatus.IMPORTING
        
        # Act
        await session_repository.update_status(session_id, new_status)
        
        # Assert
        mock_db_connection.execute.assert_called_once()
        call_args = mock_db_connection.execute.call_args[0]
        assert 'UPDATE import_sessions' in str(call_args[0])
        assert new_status.value in call_args[1].values()
```

#### 2. Integration Testing

##### API Integration Tests

```python
# API Integration Test Example
import pytest
from httpx import AsyncClient
from fastapi.testclient import TestClient
from src.main import app
from src.database import get_database
from src.auth import get_current_user
import tempfile
import os

# Test database fixture
@pytest.fixture
async def test_db():
    # Setup test database
    test_db_url = "postgresql://test:test@localhost/test_etl"
    # Database setup code here
    yield test_db_url
    # Cleanup code here

# Override dependencies for testing
@pytest.fixture
def test_client(test_db):
    def override_get_database():
        return test_db
    
    def override_get_current_user():
        return {"id": "test-user-123", "email": "test@example.com"}
    
    app.dependency_overrides[get_database] = override_get_database
    app.dependency_overrides[get_current_user] = override_get_current_user
    
    with TestClient(app) as client:
        yield client
    
    app.dependency_overrides.clear()

class TestETLAPI:
    def test_upload_file_success(self, test_client):
        # Create a temporary Excel file
        with tempfile.NamedTemporaryFile(suffix='.xlsx', delete=False) as tmp_file:
            # Write minimal Excel content
            tmp_file.write(b'PK\x03\x04')  # Minimal ZIP header for Excel
            tmp_file_path = tmp_file.name
        
        try:
            with open(tmp_file_path, 'rb') as f:
                response = test_client.post(
                    "/api/v1/etl/upload",
                    files={"file": ("test.xlsx", f, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
                )
            
            assert response.status_code == 200
            data = response.json()
            assert "sessionId" in data
            assert data["fileName"] == "test.xlsx"
            assert "columns" in data
            assert "rowCount" in data
        finally:
            os.unlink(tmp_file_path)
    
    def test_upload_file_invalid_format(self, test_client):
        with tempfile.NamedTemporaryFile(suffix='.txt', delete=False) as tmp_file:
            tmp_file.write(b'This is not an Excel file')
            tmp_file_path = tmp_file.name
        
        try:
            with open(tmp_file_path, 'rb') as f:
                response = test_client.post(
                    "/api/v1/etl/upload",
                    files={"file": ("test.txt", f, "text/plain")}
                )
            
            assert response.status_code == 400
            data = response.json()
            assert data["error"] == "validation_error"
            assert "Invalid file format" in data["message"]
        finally:
            os.unlink(tmp_file_path)
    
    def test_create_column_mapping(self, test_client):
        # First upload a file to get a session
        session_response = self._upload_test_file(test_client)
        session_id = session_response.json()["sessionId"]
        
        # Create column mapping
        mapping_data = {
            "mappings": [
                {
                    "excelColumn": "Name",
                    "databaseField": "full_name",
                    "dataType": "string",
                    "required": True,
                    "transformation": "trim"
                }
            ],
            "tableName": "test_customers",
            "importMode": "create_new"
        }
        
        response = test_client.post(
            f"/api/v1/etl/sessions/{session_id}/mapping",
            json=mapping_data
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "mappingId" in data
        assert data["validationResult"]["isValid"] is True
    
    def test_start_import(self, test_client):
        # Setup: Upload file and create mapping
        session_response = self._upload_test_file(test_client)
        session_id = session_response.json()["sessionId"]
        
        mapping_response = self._create_test_mapping(test_client, session_id)
        mapping_id = mapping_response.json()["mappingId"]
        
        # Start import
        import_data = {
            "mappingId": mapping_id,
            "batchSize": 100,
            "validateOnly": False
        }
        
        response = test_client.post(
            f"/api/v1/etl/sessions/{session_id}/import",
            json=import_data
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "importId" in data
        assert data["status"] == "started"
    
    def test_get_import_progress(self, test_client):
        # Setup: Start an import
        import_response = self._start_test_import(test_client)
        import_id = import_response.json()["importId"]
        
        # Get progress
        response = test_client.get(f"/api/v1/etl/imports/{import_id}/progress")
        
        assert response.status_code == 200
        data = response.json()
        assert "importId" in data
        assert "status" in data
        assert "progress" in data
        assert "totalRows" in data["progress"]
        assert "processedRows" in data["progress"]
    
    def _upload_test_file(self, client):
        # Helper method to upload a test file
        pass
    
    def _create_test_mapping(self, client, session_id):
        # Helper method to create a test mapping
        pass
    
    def _start_test_import(self, client):
        # Helper method to start a test import
        pass
```

##### Database Integration Tests

```python
# Database Integration Test Example
import pytest
import asyncpg
from src.repositories.session_repository import SessionRepository
from src.models.import_session import ImportSession, ImportSessionStatus

@pytest.fixture
async def test_db_connection():
    # Setup test database connection
    conn = await asyncpg.connect("postgresql://test:test@localhost/test_etl")
    
    # Setup test tables
    await conn.execute("""
        CREATE TABLE IF NOT EXISTS import_sessions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL,
            file_name VARCHAR(255) NOT NULL,
            file_size BIGINT NOT NULL,
            file_path VARCHAR(500) NOT NULL,
            original_columns JSONB NOT NULL,
            row_count INTEGER NOT NULL,
            status VARCHAR(50) NOT NULL DEFAULT 'uploaded',
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )
    """)
    
    yield conn
    
    # Cleanup
    await conn.execute("DROP TABLE IF EXISTS import_sessions")
    await conn.close()

class TestSessionRepositoryIntegration:
    @pytest.mark.asyncio
    async def test_create_and_retrieve_session(self, test_db_connection):
        # Arrange
        repository = SessionRepository(test_db_connection)
        session_data = {
            'user_id': 'user-123',
            'file_name': 'test.xlsx',
            'file_size': 1024,
            'file_path': '/tmp/test.xlsx',
            'original_columns': [{'name': 'Name', 'type': 'string'}],
            'row_count': 100
        }
        
        # Act - Create session
        created_session = await repository.create(session_data)
        
        # Act - Retrieve session
        retrieved_session = await repository.get_by_id(created_session.id)
        
        # Assert
        assert retrieved_session is not None
        assert retrieved_session.id == created_session.id
        assert retrieved_session.user_id == session_data['user_id']
        assert retrieved_session.file_name == session_data['file_name']
        assert retrieved_session.status == ImportSessionStatus.UPLOADED
    
    @pytest.mark.asyncio
    async def test_update_session_status(self, test_db_connection):
        # Arrange
        repository = SessionRepository(test_db_connection)
        session_data = {
            'user_id': 'user-123',
            'file_name': 'test.xlsx',
            'file_size': 1024,
            'file_path': '/tmp/test.xlsx',
            'original_columns': [{'name': 'Name', 'type': 'string'}],
            'row_count': 100
        }
        
        created_session = await repository.create(session_data)
        
        # Act
        await repository.update_status(created_session.id, ImportSessionStatus.IMPORTING)
        
        # Assert
        updated_session = await repository.get_by_id(created_session.id)
        assert updated_session.status == ImportSessionStatus.IMPORTING
    
    @pytest.mark.asyncio
    async def test_get_sessions_by_user(self, test_db_connection):
        # Arrange
        repository = SessionRepository(test_db_connection)
        user_id = 'user-123'
        
        # Create multiple sessions for the user
        for i in range(3):
            session_data = {
                'user_id': user_id,
                'file_name': f'test{i}.xlsx',
                'file_size': 1024,
                'file_path': f'/tmp/test{i}.xlsx',
                'original_columns': [{'name': 'Name', 'type': 'string'}],
                'row_count': 100
            }
            await repository.create(session_data)
        
        # Act
        user_sessions = await repository.get_by_user_id(user_id)
        
        # Assert
        assert len(user_sessions) == 3
        assert all(session.user_id == user_id for session in user_sessions)
```

#### 3. End-to-End Testing

##### Cypress E2E Tests

```typescript
// cypress/integration/etl-workflow.spec.ts
describe('ETL Data Import Workflow', () => {
  beforeEach(() => {
    // Login and navigate to ETL page
    cy.login('test@example.com', 'password');
    cy.visit('/etl');
  });
  
  it('should complete full data import workflow', () => {
    // Step 1: Upload Excel file
    cy.get('[data-testid="file-upload-area"]').should('be.visible');
    cy.get('input[type="file"]').selectFile('cypress/fixtures/sample-data.xlsx', {
      force: true
    });
    
    // Verify file upload success
    cy.get('[data-testid="upload-success"]').should('be.visible');
    cy.get('[data-testid="file-info"]').should('contain', 'sample-data.xlsx');
    cy.get('[data-testid="row-count"]').should('contain', '100 rows');
    
    // Step 2: Map columns
    cy.get('[data-testid="next-step-button"]').click();
    cy.get('[data-testid="column-mapping"]').should('be.visible');
    
    // Map first column
    cy.get('[data-testid="excel-column-0"]').should('contain', 'Name');
    cy.get('[data-testid="database-field-0"]').select('full_name');
    cy.get('[data-testid="data-type-0"]').select('string');
    cy.get('[data-testid="required-0"]').check();
    
    // Map second column
    cy.get('[data-testid="excel-column-1"]').should('contain', 'Email');
    cy.get('[data-testid="database-field-1"]').select('email_address');
    cy.get('[data-testid="data-type-1"]').select('email');
    cy.get('[data-testid="required-1"]').check();
    
    // Preview mapping
    cy.get('[data-testid="preview-button"]').click();
    cy.get('[data-testid="preview-table"]').should('be.visible');
    cy.get('[data-testid="preview-row-0"]').should('contain', 'John Doe');
    
    // Step 3: Configure import settings
    cy.get('[data-testid="next-step-button"]').click();
    cy.get('[data-testid="import-settings"]').should('be.visible');
    
    cy.get('[data-testid="table-name"]').type('test_customers');
    cy.get('[data-testid="import-mode"]').select('create_new');
    cy.get('[data-testid="batch-size"]').clear().type('50');
    
    // Step 4: Start import
    cy.get('[data-testid="start-import-button"]').click();
    
    // Verify import progress
    cy.get('[data-testid="import-progress"]').should('be.visible');
    cy.get('[data-testid="progress-bar"]').should('be.visible');
    cy.get('[data-testid="progress-percentage"]').should('contain', '%');
    
    // Wait for import completion
    cy.get('[data-testid="import-complete"]', { timeout: 30000 }).should('be.visible');
    cy.get('[data-testid="success-count"]').should('contain', '100');
    cy.get('[data-testid="error-count"]').should('contain', '0');
    
    // Verify success message
    cy.get('[data-testid="success-message"]').should('contain', 'Import completed successfully');
    
    // Step 5: View import results
    cy.get('[data-testid="view-results-button"]').click();
    cy.get('[data-testid="results-table"]').should('be.visible');
    cy.get('[data-testid="results-table"] tbody tr').should('have.length', 100);
  });
  
  it('should handle file upload errors gracefully', () => {
    // Try to upload invalid file
    cy.get('input[type="file"]').selectFile('cypress/fixtures/invalid-file.txt', {
      force: true
    });
    
    // Verify error message
    cy.get('[data-testid="error-message"]').should('be.visible');
    cy.get('[data-testid="error-message"]').should('contain', 'Invalid file format');
    
    // Verify upload button is disabled
    cy.get('[data-testid="upload-button"]').should('be.disabled');
  });
  
  it('should handle mapping validation errors', () => {
    // Upload valid file
    cy.get('input[type="file"]').selectFile('cypress/fixtures/sample-data.xlsx', {
      force: true
    });
    cy.get('[data-testid="next-step-button"]').click();
    
    // Try to proceed without mapping columns
    cy.get('[data-testid="next-step-button"]').click();
    
    // Verify validation errors
    cy.get('[data-testid="validation-errors"]').should('be.visible');
    cy.get('[data-testid="validation-error"]').should('contain', 'Please map all required columns');
  });
  
  it('should allow import cancellation', () => {
    // Complete upload and mapping steps
    cy.uploadAndMapFile('cypress/fixtures/large-dataset.xlsx');
    
    // Start import
    cy.get('[data-testid="start-import-button"]').click();
    cy.get('[data-testid="import-progress"]').should('be.visible');
    
    // Cancel import
    cy.get('[data-testid="cancel-import-button"]').click();
    cy.get('[data-testid="confirm-cancel-button"]').click();
    
    // Verify cancellation
    cy.get('[data-testid="import-cancelled"]').should('be.visible');
    cy.get('[data-testid="cancel-message"]').should('contain', 'Import cancelled by user');
  });
});

// Custom Cypress commands
Cypress.Commands.add('login', (email: string, password: string) => {
  cy.request({
    method: 'POST',
    url: '/api/auth/login',
    body: { email, password }
  }).then((response) => {
    window.localStorage.setItem('authToken', response.body.token);
  });
});

Cypress.Commands.add('uploadAndMapFile', (filePath: string) => {
  cy.get('input[type="file"]').selectFile(filePath, { force: true });
  cy.get('[data-testid="next-step-button"]').click();
  
  // Auto-map columns (simplified for testing)
  cy.get('[data-testid="auto-map-button"]').click();
  cy.get('[data-testid="next-step-button"]').click();
});
```

This comprehensive testing strategy ensures that the ETL tool is thoroughly tested at all levels, from individual components to complete user workflows. The tests provide confidence in the system's reliability and help catch issues early in the development process.##
 Complete Application Suite Architecture

While Phase 1 focuses on the ETL tool, the overall system architecture must accommodate all 34 applications. Here's the comprehensive design for the entire ecosystem:

### Application Service Architecture Overview

```mermaid
graph TB
    subgraph "Data & Analytics Layer"
        ETL[ETL Service]
        REPORT[Report Builder Service]
        ANALYTICS[Analytics & ML Service]
    end
    
    subgraph "Application Building Layer"
        UI_BUILDER[UI Builder Service]
        FORM_BUILDER[Form Builder Service]
        MOBILE_GEN[Mobile Generator Service]
        API_GATEWAY[API Gateway Service]
    end
    
    subgraph "Project & Task Management Layer"
        PROJECT_MGT[Project Management Service]
        TASK_MGT[Task Management Service]
        WORKFLOW[Workflow Engine Service]
    end
    
    subgraph "Communication & Collaboration Layer"
        COLLAB[Collaboration Service]
        VIDEO_CONF[Video Conference Service]
        KNOWLEDGE[Knowledge Base Service]
        HELPDESK[Help Desk Service]
    end
    
    subgraph "Business & Customer Layer"
        CRM[CRM Service]
        CUSTOMER_SUPPORT[Customer Support Service]
        SURVEY[Survey Service]
        MARKETING[Marketing Automation Service]
    end
    
    subgraph "E-commerce & Financial Layer"
        ECOMMERCE[E-commerce Service]
        PAYMENT[Payment Processing Service]
        INVOICING[Invoicing Service]
        FINANCIAL[Financial Analytics Service]
    end
    
    subgraph "Content & Digital Assets Layer"
        CMS[CMS Service]
        DAM[Digital Asset Management Service]
        EMAIL_MARKETING[Email Marketing Service]
        BLOG[Blog Publishing Service]
    end
    
    subgraph "HR & People Management Layer"
        HR[HR Management Service]
        LMS[Learning Management Service]
        PERFORMANCE[Performance Management Service]
        RECRUITMENT[Recruitment Service]
    end
    
    subgraph "Operations & Industry Layer"
        INVENTORY[Inventory Management Service]
        MANUFACTURING[Manufacturing Service]
        DEVOPS[DevOps Service]
        DB_ADMIN[Database Admin Service]
    end
    
    subgraph "Shared Core Services"
        USER_SERVICE[User Service]
        AUTH_SERVICE[Auth Service]
        NOTIFICATION[Notification Service]
        FILE_SERVICE[File Service]
        SEARCH_SERVICE[Search Service]
        AUDIT_SERVICE[Audit Service]
    end
    
    subgraph "Data Storage Layer"
        POSTGRES[(PostgreSQL)]
        MONGO[(MongoDB)]
        REDIS[(Redis)]
        ELASTIC[(Elasticsearch)]
        INFLUX[(InfluxDB)]
        MINIO[(MinIO)]
    end
    
    subgraph "Message & Event Layer"
        KAFKA[Apache Kafka]
        EVENT_STORE[Event Store]
    end
```

### Phase 2: Report Builder & UI Builder Services

#### Report Builder Service Architecture

```mermaid
graph TB
    subgraph "Report Builder Service"
        subgraph "API Layer"
            REPORT_API[Report API]
            TEMPLATE_API[Template API]
            QUERY_API[Query Builder API]
            EXPORT_API[Export API]
        end
        
        subgraph "Business Logic Layer"
            REPORT_ENGINE[Report Engine]
            QUERY_BUILDER[Visual Query Builder]
            CHART_GENERATOR[Chart Generator]
            TEMPLATE_MANAGER[Template Manager]
            EXPORT_PROCESSOR[Export Processor]
        end
        
        subgraph "Data Access Layer"
            REPORT_REPO[Report Repository]
            TEMPLATE_REPO[Template Repository]
            QUERY_REPO[Query Repository]
            SCHEMA_SERVICE[Schema Service]
        end
    end
    
    REPORT_API --> REPORT_ENGINE
    TEMPLATE_API --> TEMPLATE_MANAGER
    QUERY_API --> QUERY_BUILDER
    EXPORT_API --> EXPORT_PROCESSOR
    
    REPORT_ENGINE --> REPORT_REPO
    TEMPLATE_MANAGER --> TEMPLATE_REPO
    QUERY_BUILDER --> SCHEMA_SERVICE
    EXPORT_PROCESSOR --> FILE_SERVICE
```

#### UI Builder Service Architecture

```mermaid
graph TB
    subgraph "UI Builder Service"
        subgraph "API Layer"
            COMPONENT_API[Component API]
            TEMPLATE_API[Template API]
            PREVIEW_API[Preview API]
            PUBLISH_API[Publish API]
        end
        
        subgraph "Business Logic Layer"
            COMPONENT_MANAGER[Component Manager]
            LAYOUT_ENGINE[Layout Engine]
            THEME_MANAGER[Theme Manager]
            CODE_GENERATOR[Code Generator]
            PREVIEW_ENGINE[Preview Engine]
        end
        
        subgraph "Component Library"
            BASIC_COMPONENTS[Basic Components]
            CHART_COMPONENTS[Chart Components]
            FORM_COMPONENTS[Form Components]
            PROJECT_COMPONENTS[Project Management Components]
            CUSTOM_COMPONENTS[Custom Components]
        end
        
        subgraph "Data Access Layer"
            TEMPLATE_REPO[Template Repository]
            COMPONENT_REPO[Component Repository]
            THEME_REPO[Theme Repository]
        end
    end
    
    COMPONENT_API --> COMPONENT_MANAGER
    TEMPLATE_API --> LAYOUT_ENGINE
    PREVIEW_API --> PREVIEW_ENGINE
    PUBLISH_API --> CODE_GENERATOR
    
    COMPONENT_MANAGER --> BASIC_COMPONENTS
    COMPONENT_MANAGER --> CHART_COMPONENTS
    COMPONENT_MANAGER --> FORM_COMPONENTS
    COMPONENT_MANAGER --> PROJECT_COMPONENTS
    
    LAYOUT_ENGINE --> TEMPLATE_REPO
    THEME_MANAGER --> THEME_REPO
```

### Phase 3: Project & Task Management Services

#### Project Management Service Architecture

```mermaid
graph TB
    subgraph "Project Management Service"
        subgraph "API Layer"
            PROJECT_API[Project API]
            TASK_API[Task API]
            TEAM_API[Team API]
            GANTT_API[Gantt API]
            KANBAN_API[Kanban API]
        end
        
        subgraph "Business Logic Layer"
            PROJECT_MANAGER[Project Manager]
            TASK_MANAGER[Task Manager]
            RESOURCE_MANAGER[Resource Manager]
            TIMELINE_MANAGER[Timeline Manager]
            COLLABORATION_MANAGER[Collaboration Manager]
        end
        
        subgraph "Domain Models"
            PROJECT_MODEL[Project Model]
            TASK_MODEL[Task Model]
            MILESTONE_MODEL[Milestone Model]
            RESOURCE_MODEL[Resource Model]
            DEPENDENCY_MODEL[Dependency Model]
        end
        
        subgraph "Data Access Layer"
            PROJECT_REPO[Project Repository]
            TASK_REPO[Task Repository]
            RESOURCE_REPO[Resource Repository]
            TIMELINE_REPO[Timeline Repository]
        end
    end
    
    PROJECT_API --> PROJECT_MANAGER
    TASK_API --> TASK_MANAGER
    TEAM_API --> RESOURCE_MANAGER
    GANTT_API --> TIMELINE_MANAGER
    KANBAN_API --> COLLABORATION_MANAGER
    
    PROJECT_MANAGER --> PROJECT_MODEL
    TASK_MANAGER --> TASK_MODEL
    RESOURCE_MANAGER --> RESOURCE_MODEL
    TIMELINE_MANAGER --> MILESTONE_MODEL
    
    PROJECT_MANAGER --> PROJECT_REPO
    TASK_MANAGER --> TASK_REPO
    RESOURCE_MANAGER --> RESOURCE_REPO
    TIMELINE_MANAGER --> TIMELINE_REPO
```

### Phase 4: Communication & Collaboration Services

#### Video Conferencing Service Architecture

```mermaid
graph TB
    subgraph "Video Conferencing Service"
        subgraph "API Layer"
            MEETING_API[Meeting API]
            ROOM_API[Room API]
            RECORDING_API[Recording API]
            STREAMING_API[Streaming API]
        end
        
        subgraph "Business Logic Layer"
            MEETING_MANAGER[Meeting Manager]
            ROOM_MANAGER[Room Manager]
            MEDIA_PROCESSOR[Media Processor]
            RECORDING_MANAGER[Recording Manager]
            STREAMING_MANAGER[Streaming Manager]
        end
        
        subgraph "WebRTC Layer"
            SIGNALING_SERVER[Signaling Server]
            MEDIA_SERVER[Media Server]
            TURN_SERVER[TURN Server]
            SFU[Selective Forwarding Unit]
        end
        
        subgraph "Data Access Layer"
            MEETING_REPO[Meeting Repository]
            RECORDING_REPO[Recording Repository]
            PARTICIPANT_REPO[Participant Repository]
        end
    end
    
    MEETING_API --> MEETING_MANAGER
    ROOM_API --> ROOM_MANAGER
    RECORDING_API --> RECORDING_MANAGER
    STREAMING_API --> STREAMING_MANAGER
    
    MEETING_MANAGER --> SIGNALING_SERVER
    MEDIA_PROCESSOR --> MEDIA_SERVER
    STREAMING_MANAGER --> SFU
    
    MEETING_MANAGER --> MEETING_REPO
    RECORDING_MANAGER --> RECORDING_REPO
```

### Phase 5: Business & Customer Management Services

#### CRM Service Architecture

```mermaid
graph TB
    subgraph "CRM Service"
        subgraph "API Layer"
            CONTACT_API[Contact API]
            LEAD_API[Lead API]
            OPPORTUNITY_API[Opportunity API]
            PIPELINE_API[Pipeline API]
            ANALYTICS_API[Analytics API]
        end
        
        subgraph "Business Logic Layer"
            CONTACT_MANAGER[Contact Manager]
            LEAD_MANAGER[Lead Manager]
            OPPORTUNITY_MANAGER[Opportunity Manager]
            PIPELINE_MANAGER[Pipeline Manager]
            SALES_ANALYTICS[Sales Analytics]
        end
        
        subgraph "Domain Models"
            CONTACT_MODEL[Contact Model]
            LEAD_MODEL[Lead Model]
            OPPORTUNITY_MODEL[Opportunity Model]
            ACCOUNT_MODEL[Account Model]
            ACTIVITY_MODEL[Activity Model]
        end
        
        subgraph "Data Access Layer"
            CONTACT_REPO[Contact Repository]
            LEAD_REPO[Lead Repository]
            OPPORTUNITY_REPO[Opportunity Repository]
            ACTIVITY_REPO[Activity Repository]
        end
        
        subgraph "Integration Layer"
            EMAIL_INTEGRATION[Email Integration]
            CALENDAR_INTEGRATION[Calendar Integration]
            SOCIAL_INTEGRATION[Social Media Integration]
            MARKETING_INTEGRATION[Marketing Integration]
        end
    end
    
    CONTACT_API --> CONTACT_MANAGER
    LEAD_API --> LEAD_MANAGER
    OPPORTUNITY_API --> OPPORTUNITY_MANAGER
    PIPELINE_API --> PIPELINE_MANAGER
    ANALYTICS_API --> SALES_ANALYTICS
    
    CONTACT_MANAGER --> CONTACT_MODEL
    LEAD_MANAGER --> LEAD_MODEL
    OPPORTUNITY_MANAGER --> OPPORTUNITY_MODEL
    
    CONTACT_MANAGER --> EMAIL_INTEGRATION
    LEAD_MANAGER --> MARKETING_INTEGRATION
    OPPORTUNITY_MANAGER --> CALENDAR_INTEGRATION
```

### Phase 6: E-commerce & Financial Services

#### E-commerce Service Architecture

```mermaid
graph TB
    subgraph "E-commerce Service"
        subgraph "API Layer"
            PRODUCT_API[Product API]
            CART_API[Cart API]
            ORDER_API[Order API]
            PAYMENT_API[Payment API]
            INVENTORY_API[Inventory API]
        end
        
        subgraph "Business Logic Layer"
            PRODUCT_MANAGER[Product Manager]
            CART_MANAGER[Cart Manager]
            ORDER_MANAGER[Order Manager]
            PAYMENT_PROCESSOR[Payment Processor]
            INVENTORY_MANAGER[Inventory Manager]
        end
        
        subgraph "Domain Models"
            PRODUCT_MODEL[Product Model]
            CART_MODEL[Cart Model]
            ORDER_MODEL[Order Model]
            PAYMENT_MODEL[Payment Model]
            CUSTOMER_MODEL[Customer Model]
        end
        
        subgraph "External Integrations"
            STRIPE_INTEGRATION[Stripe Integration]
            PAYPAL_INTEGRATION[PayPal Integration]
            SHIPPING_INTEGRATION[Shipping Integration]
            TAX_INTEGRATION[Tax Integration]
        end
        
        subgraph "Data Access Layer"
            PRODUCT_REPO[Product Repository]
            ORDER_REPO[Order Repository]
            CUSTOMER_REPO[Customer Repository]
            PAYMENT_REPO[Payment Repository]
        end
    end
    
    PRODUCT_API --> PRODUCT_MANAGER
    CART_API --> CART_MANAGER
    ORDER_API --> ORDER_MANAGER
    PAYMENT_API --> PAYMENT_PROCESSOR
    
    PAYMENT_PROCESSOR --> STRIPE_INTEGRATION
    PAYMENT_PROCESSOR --> PAYPAL_INTEGRATION
    ORDER_MANAGER --> SHIPPING_INTEGRATION
    
    PRODUCT_MANAGER --> PRODUCT_REPO
    ORDER_MANAGER --> ORDER_REPO
    CART_MANAGER --> CUSTOMER_REPO
```

### Cross-Service Communication Patterns

#### Event-Driven Communication

```mermaid
graph LR
    subgraph "Event Producers"
        ETL_SERVICE[ETL Service]
        USER_SERVICE[User Service]
        PROJECT_SERVICE[Project Service]
        CRM_SERVICE[CRM Service]
        ECOMMERCE_SERVICE[E-commerce Service]
    end
    
    subgraph "Event Topics"
        USER_EVENTS[user.events]
        DATA_EVENTS[data.events]
        PROJECT_EVENTS[project.events]
        CUSTOMER_EVENTS[customer.events]
        ORDER_EVENTS[order.events]
        NOTIFICATION_EVENTS[notification.events]
    end
    
    subgraph "Event Consumers"
        NOTIFICATION_SERVICE[Notification Service]
        ANALYTICS_SERVICE[Analytics Service]
        SEARCH_SERVICE[Search Service]
        AUDIT_SERVICE[Audit Service]
        REPORTING_SERVICE[Reporting Service]
    end
    
    ETL_SERVICE --> DATA_EVENTS
    USER_SERVICE --> USER_EVENTS
    PROJECT_SERVICE --> PROJECT_EVENTS
    CRM_SERVICE --> CUSTOMER_EVENTS
    ECOMMERCE_SERVICE --> ORDER_EVENTS
    
    USER_EVENTS --> NOTIFICATION_SERVICE
    DATA_EVENTS --> ANALYTICS_SERVICE
    PROJECT_EVENTS --> SEARCH_SERVICE
    CUSTOMER_EVENTS --> AUDIT_SERVICE
    ORDER_EVENTS --> REPORTING_SERVICE
    
    NOTIFICATION_SERVICE --> NOTIFICATION_EVENTS
    ANALYTICS_SERVICE --> NOTIFICATION_EVENTS
    SEARCH_SERVICE --> NOTIFICATION_EVENTS
```

#### API Gateway Routing

```mermaid
graph TB
    subgraph "Client Applications"
        WEB_APP[Web Application]
        MOBILE_APP[Mobile Application]
        THIRD_PARTY[Third-party Clients]
    end
    
    subgraph "API Gateway"
        GATEWAY[Kong API Gateway]
        AUTH_PLUGIN[Authentication Plugin]
        RATE_LIMIT[Rate Limiting Plugin]
        LOGGING[Logging Plugin]
        CORS[CORS Plugin]
    end
    
    subgraph "Service Routes"
        ETL_ROUTE[/api/v1/etl/*]
        REPORT_ROUTE[/api/v1/reports/*]
        PROJECT_ROUTE[/api/v1/projects/*]
        CRM_ROUTE[/api/v1/crm/*]
        ECOMMERCE_ROUTE[/api/v1/ecommerce/*]
        USER_ROUTE[/api/v1/users/*]
    end
    
    subgraph "Backend Services"
        ETL_SERVICE[ETL Service]
        REPORT_SERVICE[Report Service]
        PROJECT_SERVICE[Project Service]
        CRM_SERVICE[CRM Service]
        ECOMMERCE_SERVICE[E-commerce Service]
        USER_SERVICE[User Service]
    end
    
    WEB_APP --> GATEWAY
    MOBILE_APP --> GATEWAY
    THIRD_PARTY --> GATEWAY
    
    GATEWAY --> AUTH_PLUGIN
    GATEWAY --> RATE_LIMIT
    GATEWAY --> LOGGING
    GATEWAY --> CORS
    
    GATEWAY --> ETL_ROUTE
    GATEWAY --> REPORT_ROUTE
    GATEWAY --> PROJECT_ROUTE
    GATEWAY --> CRM_ROUTE
    GATEWAY --> ECOMMERCE_ROUTE
    GATEWAY --> USER_ROUTE
    
    ETL_ROUTE --> ETL_SERVICE
    REPORT_ROUTE --> REPORT_SERVICE
    PROJECT_ROUTE --> PROJECT_SERVICE
    CRM_ROUTE --> CRM_SERVICE
    ECOMMERCE_ROUTE --> ECOMMERCE_SERVICE
    USER_ROUTE --> USER_SERVICE
```

### Shared Data Models Across Services

#### User Management Models

```sql
-- Users table (shared across all services)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    avatar_url VARCHAR(500),
    timezone VARCHAR(50) DEFAULT 'UTC',
    language VARCHAR(10) DEFAULT 'en',
    status VARCHAR(20) DEFAULT 'active',
    email_verified BOOLEAN DEFAULT FALSE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_status CHECK (status IN ('active', 'inactive', 'suspended', 'deleted'))
);

-- Organizations table (multi-tenancy support)
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    domain VARCHAR(255),
    logo_url VARCHAR(500),
    settings JSONB DEFAULT '{}',
    subscription_plan VARCHAR(50) DEFAULT 'free',
    subscription_status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_subscription_plan CHECK (subscription_plan IN ('free', 'basic', 'professional', 'enterprise')),
    CONSTRAINT valid_subscription_status CHECK (subscription_status IN ('active', 'cancelled', 'expired', 'suspended'))
);

-- User organization memberships
CREATE TABLE user_organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL DEFAULT 'member',
    permissions JSONB DEFAULT '[]',
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(user_id, organization_id),
    CONSTRAINT valid_role CHECK (role IN ('owner', 'admin', 'manager', 'member', 'viewer'))
);
```

#### Shared Event Models

```sql
-- Event store for all services
CREATE TABLE event_store (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_id UUID NOT NULL,
    aggregate_type VARCHAR(100) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    event_version INTEGER NOT NULL DEFAULT 1,
    event_data JSONB NOT NULL,
    metadata JSONB DEFAULT '{}',
    user_id UUID REFERENCES users(id),
    organization_id UUID REFERENCES organizations(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(aggregate_id, event_version)
);

CREATE INDEX idx_event_store_aggregate ON event_store(aggregate_id, aggregate_type);
CREATE INDEX idx_event_store_type ON event_store(event_type);
CREATE INDEX idx_event_store_created_at ON event_store(created_at);
```

#### File Management Models

```sql
-- Shared file storage across all services
CREATE TABLE files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_name VARCHAR(255) NOT NULL,
    stored_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    storage_provider VARCHAR(50) DEFAULT 'minio',
    checksum VARCHAR(64),
    metadata JSONB DEFAULT '{}',
    uploaded_by UUID NOT NULL REFERENCES users(id),
    organization_id UUID NOT NULL REFERENCES organizations(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT valid_storage_provider CHECK (storage_provider IN ('minio', 's3', 'gcs', 'azure'))
);

CREATE INDEX idx_files_uploaded_by ON files(uploaded_by);
CREATE INDEX idx_files_organization ON files(organization_id);
CREATE INDEX idx_files_created_at ON files(created_at);
```

### Service Integration Patterns

#### Saga Pattern for Distributed Transactions

```typescript
// Example: E-commerce Order Processing Saga
export class OrderProcessingSaga {
  constructor(
    private orderService: OrderService,
    private paymentService: PaymentService,
    private inventoryService: InventoryService,
    private shippingService: ShippingService,
    private notificationService: NotificationService
  ) {}
  
  async processOrder(orderData: CreateOrderRequest): Promise<OrderResult> {
    const sagaId = generateUUID();
    const compensations: CompensationAction[] = [];
    
    try {
      // Step 1: Create order
      const order = await this.orderService.createOrder(orderData);
      compensations.push(() => this.orderService.cancelOrder(order.id));
      
      // Step 2: Reserve inventory
      const reservation = await this.inventoryService.reserveItems(order.items);
      compensations.push(() => this.inventoryService.releaseReservation(reservation.id));
      
      // Step 3: Process payment
      const payment = await this.paymentService.processPayment({
        orderId: order.id,
        amount: order.total,
        paymentMethod: orderData.paymentMethod
      });
      compensations.push(() => this.paymentService.refundPayment(payment.id));
      
      // Step 4: Create shipment
      const shipment = await this.shippingService.createShipment({
        orderId: order.id,
        items: order.items,
        address: orderData.shippingAddress
      });
      compensations.push(() => this.shippingService.cancelShipment(shipment.id));
      
      // Step 5: Send confirmation
      await this.notificationService.sendOrderConfirmation({
        userId: order.userId,
        orderId: order.id,
        email: orderData.email
      });
      
      // Mark order as confirmed
      await this.orderService.confirmOrder(order.id);
      
      return { success: true, orderId: order.id };
      
    } catch (error) {
      // Execute compensations in reverse order
      for (const compensation of compensations.reverse()) {
        try {
          await compensation();
        } catch (compensationError) {
          console.error('Compensation failed:', compensationError);
        }
      }
      
      throw new OrderProcessingError('Order processing failed', error);
    }
  }
}
```

#### Circuit Breaker for Service Resilience

```typescript
// Service-to-service communication with circuit breaker
export class ServiceClient {
  private circuitBreakers: Map<string, CircuitBreaker> = new Map();
  
  constructor(private httpClient: HttpClient) {}
  
  async callService<T>(
    serviceName: string,
    endpoint: string,
    data?: any,
    options?: RequestOptions
  ): Promise<T> {
    const circuitBreaker = this.getCircuitBreaker(serviceName);
    
    return circuitBreaker.execute(async () => {
      const response = await this.httpClient.request({
        url: `${this.getServiceUrl(serviceName)}${endpoint}`,
        method: options?.method || 'GET',
        data,
        timeout: options?.timeout || 5000,
        headers: {
          'Authorization': `Bearer ${await this.getServiceToken()}`,
          'X-Request-ID': generateRequestId(),
          ...options?.headers
        }
      });
      
      return response.data;
    });
  }
  
  private getCircuitBreaker(serviceName: string): CircuitBreaker {
    if (!this.circuitBreakers.has(serviceName)) {
      this.circuitBreakers.set(serviceName, new CircuitBreaker({
        failureThreshold: 5,
        recoveryTimeout: 30000,
        monitoringPeriod: 10000
      }));
    }
    
    return this.circuitBreakers.get(serviceName)!;
  }
  
  private getServiceUrl(serviceName: string): string {
    return process.env[`${serviceName.toUpperCase()}_SERVICE_URL`] || 
           `http://${serviceName}-service:8000`;
  }
  
  private async getServiceToken(): Promise<string> {
    // Service-to-service authentication
    return await this.authService.getServiceToken();
  }
}
```

This comprehensive design now covers all 34 applications in the ecosystem, showing how they integrate and communicate with each other while maintaining the detailed Phase 1 ETL focus for immediate implementation.