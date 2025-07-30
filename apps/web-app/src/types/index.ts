// Global type definitions for the web application

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  organizationId: string;
  roles: string[];
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  domain?: string;
  logoUrl?: string;
  settings: Record<string, any>;
  subscriptionPlan: 'free' | 'basic' | 'professional' | 'enterprise';
  subscriptionStatus: 'active' | 'cancelled' | 'expired' | 'suspended';
  createdAt: string;
  updatedAt: string;
}

// ETL Types
export interface ImportSession {
  id: string;
  userId: string;
  fileName: string;
  fileSize: number;
  filePath: string;
  originalColumns: ExcelColumn[];
  rowCount: number;
  status: ImportSessionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ExcelColumn {
  name: string;
  type: string;
  sampleValues: any[];
  nullCount: number;
  uniqueCount: number;
}

export enum ImportSessionStatus {
  UPLOADED = 'uploaded',
  MAPPED = 'mapped',
  IMPORTING = 'importing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export interface ColumnMapping {
  id: string;
  sessionId: string;
  excelColumn: string;
  databaseField: string;
  dataType: DataType;
  isRequired: boolean;
  transformationRules: TransformationRule[];
  validationRules: ValidationRule[];
}

export enum DataType {
  STRING = 'string',
  INTEGER = 'integer',
  DECIMAL = 'decimal',
  BOOLEAN = 'boolean',
  DATE = 'date',
  DATETIME = 'datetime',
  EMAIL = 'email',
  URL = 'url',
}

export interface TransformationRule {
  type: string;
  parameters: Record<string, any>;
}

export interface ValidationRule {
  type: string;
  parameters: Record<string, any>;
}

export interface ImportExecution {
  id: string;
  sessionId: string;
  mappingId: string;
  tableName: string;
  importMode: ImportMode;
  batchSize: number;
  totalRows: number;
  processedRows: number;
  successfulRows: number;
  failedRows: number;
  status: ImportExecutionStatus;
  startedAt?: string;
  completedAt?: string;
  errorSummary?: ErrorSummary;
}

export enum ImportMode {
  CREATE_NEW = 'create_new',
  APPEND = 'append',
  REPLACE = 'replace',
}

export enum ImportExecutionStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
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

export interface ImportProgress {
  importId: string;
  status: ImportExecutionStatus;
  totalRows: number;
  processedRows: number;
  successfulRows: number;
  failedRows: number;
  percentage: number;
  errors: ImportError[];
  estimatedTimeRemaining?: string;
}

// API Response Types
export interface ApiResponse<T = any> {
  data?: T;
  message?: string;
  success: boolean;
  timestamp: string;
}

export interface ApiError {
  error: string;
  message: string;
  details?: Record<string, any>;
  timestamp: string;
  path: string;
  correlationId?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Form Types
export interface FileUploadFormData {
  file: File;
  description?: string;
  tags?: string[];
}

export interface ColumnMappingFormData {
  mappings: ColumnMappingInput[];
  tableName: string;
  importMode: ImportMode;
}

export interface ColumnMappingInput {
  excelColumn: string;
  databaseField: string;
  dataType: DataType;
  isRequired: boolean;
  transformationRules?: TransformationRule[];
  validationRules?: ValidationRule[];
}

export interface ImportExecutionFormData {
  mappingId: string;
  batchSize: number;
  validateOnly: boolean;
}

// UI State Types
export interface LoadingState {
  isLoading: boolean;
  message?: string;
}

export interface ErrorState {
  hasError: boolean;
  error?: Error | ApiError;
  message?: string;
}

// WebSocket Types
export interface WebSocketMessage {
  type: string;
  data: any;
  timestamp: string;
  correlationId?: string;
}

export interface ProgressUpdate extends WebSocketMessage {
  type: 'progress';
  data: ImportProgress;
}

export interface ErrorUpdate extends WebSocketMessage {
  type: 'error';
  data: ImportError;
}

export interface CompletionUpdate extends WebSocketMessage {
  type: 'complete';
  data: {
    importId: string;
    status: ImportExecutionStatus;
    summary: {
      totalRows: number;
      successfulRows: number;
      failedRows: number;
      duration: number;
    };
  };
}

// Navigation Types
export interface NavigationItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  path: string;
  children?: NavigationItem[];
  permissions?: string[];
}

// Theme Types
export interface ThemeConfig {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  borderColor: string;
  borderRadius: number;
  fontSize: number;
  fontFamily: string;
}

// Utility Types
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// Event Types
export interface AppEvent {
  type: string;
  payload: any;
  timestamp: string;
  source: string;
}

export interface FileUploadEvent extends AppEvent {
  type: 'file_upload';
  payload: {
    sessionId: string;
    fileName: string;
    fileSize: number;
    status: 'started' | 'progress' | 'completed' | 'failed';
    progress?: number;
  };
}

export interface ImportEvent extends AppEvent {
  type: 'import_progress';
  payload: ImportProgress;
}