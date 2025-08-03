/**
 * File Upload Component
 * 
 * Drag-and-drop file upload interface with progress tracking,
 * validation feedback, and file management capabilities.
 */

import React, { useState, useCallback, useRef } from 'react';
import {
  Upload,
  Button,
  Progress,
  Alert,
  Card,
  List,
  Typography,
  Space,
  Tag,
  Popconfirm,
  message,
  Modal,
  Descriptions,
  Spin
} from 'antd';
import {
  InboxOutlined,
  UploadOutlined,
  DeleteOutlined,
  EyeOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  FileExcelOutlined
} from '@ant-design/icons';
import type { UploadProps, UploadFile } from 'antd/es/upload/interface';

const { Dragger } = Upload;
const { Title, Text } = Typography;

interface FileValidationError {
  type: 'size' | 'format' | 'content' | 'security';
  message: string;
  details?: string;
}

interface UploadedFileInfo {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  status: 'uploading' | 'success' | 'error' | 'validating';
  progress: number;
  validationErrors: FileValidationError[];
  metadata?: {
    sheets?: string[];
    totalRows?: number;
    totalColumns?: number;
    previewData?: any[][];
  };
}

interface FileUploadProps {
  onFileUploaded?: (fileInfo: UploadedFileInfo) => void;
  onFileRemoved?: (fileId: string) => void;
  onFileReplaced?: (oldFileId: string, newFileInfo: UploadedFileInfo) => void;
  maxFileSize?: number; // in MB
  allowedFormats?: string[];
  multiple?: boolean;
  disabled?: boolean;
}

const FileUpload: React.FC<FileUploadProps> = ({
  onFileUploaded,
  onFileRemoved,
  onFileReplaced,
  maxFileSize = 100,
  allowedFormats = ['.xlsx', '.xls'],
  multiple = false,
  disabled = false
}) => {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFileInfo[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [previewModalVisible, setPreviewModalVisible] = useState(false);
  const [previewFile, setPreviewFile] = useState<UploadedFileInfo | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Validate file before upload
  const validateFile = useCallback((file: File): FileValidationError[] => {
    const errors: FileValidationError[] = [];

    // Check file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > maxFileSize) {
      errors.push({
        type: 'size',
        message: `File size exceeds ${maxFileSize}MB limit`,
        details: `Current size: ${fileSizeMB.toFixed(2)}MB`
      });
    }

    // Check file format
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!allowedFormats.includes(fileExtension)) {
      errors.push({
        type: 'format',
        message: `File format not supported`,
        details: `Allowed formats: ${allowedFormats.join(', ')}`
      });
    }

    // Check file name for security
    const dangerousChars = /[<>:"/\\|?*]/;
    if (dangerousChars.test(file.name)) {
      errors.push({
        type: 'security',
        message: 'File name contains invalid characters',
        details: 'Please rename the file to remove special characters'
      });
    }

    return errors;
  }, [maxFileSize, allowedFormats]);

  // Simulate file upload with progress
  const uploadFile = useCallback(async (file: File): Promise<UploadedFileInfo> => {
    const fileId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const fileInfo: UploadedFileInfo = {
      id: fileId,
      name: file.name,
      size: file.size,
      type: file.type,
      uploadedAt: new Date().toISOString(),
      status: 'uploading',
      progress: 0,
      validationErrors: []
    };

    // Add to uploaded files list
    setUploadedFiles(prev => [...prev, fileInfo]);

    try {
      // Simulate upload progress
      for (let progress = 0; progress <= 100; progress += 10) {
        await new Promise(resolve => setTimeout(resolve, 200));
        
        setUploadedFiles(prev => 
          prev.map(f => 
            f.id === fileId 
              ? { ...f, progress }
              : f
          )
        );
      }

      // Simulate file processing and metadata extraction
      fileInfo.status = 'validating';
      setUploadedFiles(prev => 
        prev.map(f => 
          f.id === fileId 
            ? { ...f, status: 'validating' }
            : f
        )
      );

      await new Promise(resolve => setTimeout(resolve, 1000));

      // Simulate metadata extraction
      const metadata = {
        sheets: ['Sheet1', 'Data', 'Summary'],
        totalRows: Math.floor(Math.random() * 10000) + 100,
        totalColumns: Math.floor(Math.random() * 20) + 5,
        previewData: [
          ['Name', 'Email', 'Age', 'City', 'Country'],
          ['John Doe', 'john@example.com', '30', 'New York', 'USA'],
          ['Jane Smith', 'jane@example.com', '25', 'London', 'UK'],
          ['Bob Johnson', 'bob@example.com', '35', 'Toronto', 'Canada']
        ]
      };

      const updatedFileInfo = {
        ...fileInfo,
        status: 'success' as const,
        progress: 100,
        metadata
      };

      setUploadedFiles(prev => 
        prev.map(f => 
          f.id === fileId 
            ? updatedFileInfo
            : f
        )
      );

      if (onFileUploaded) {
        onFileUploaded(updatedFileInfo);
      }

      message.success(`File "${file.name}" uploaded successfully`);
      return updatedFileInfo;

    } catch (error) {
      const errorFileInfo = {
        ...fileInfo,
        status: 'error' as const,
        validationErrors: [{
          type: 'content' as const,
          message: 'Upload failed',
          details: error instanceof Error ? error.message : 'Unknown error'
        }]
      };

      setUploadedFiles(prev => 
        prev.map(f => 
          f.id === fileId 
            ? errorFileInfo
            : f
        )
      );

      message.error(`Failed to upload "${file.name}"`);
      throw error;
    }
  }, [onFileUploaded]);

  // Handle file selection
  const handleFileSelect = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    
    for (const file of fileArray) {
      const validationErrors = validateFile(file);
      
      if (validationErrors.length > 0) {
        // Show validation errors
        const errorMessages = validationErrors.map(e => e.message).join(', ');
        message.error(`${file.name}: ${errorMessages}`);
        continue;
      }

      try {
        await uploadFile(file);
      } catch (error) {
        console.error('Upload failed:', error);
      }
    }
  }, [validateFile, uploadFile]);

  // Handle drag and drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (disabled) return;
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files);
    }
  }, [disabled, handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  // Handle file input change
  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files);
    }
    // Reset input value to allow re-uploading the same file
    e.target.value = '';
  }, [handleFileSelect]);

  // Remove file
  const handleRemoveFile = useCallback((fileId: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
    if (onFileRemoved) {
      onFileRemoved(fileId);
    }
    message.success('File removed');
  }, [onFileRemoved]);

  // Replace file
  const handleReplaceFile = useCallback((fileId: string) => {
    if (fileInputRef.current) {
      fileInputRef.current.setAttribute('data-replace-id', fileId);
      fileInputRef.current.click();
    }
  }, []);

  // Preview file
  const handlePreviewFile = useCallback((file: UploadedFileInfo) => {
    setPreviewFile(file);
    setPreviewModalVisible(true);
  }, []);

  // Format file size
  const formatFileSize = useCallback((bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }, []);

  // Get status color
  const getStatusColor = useCallback((status: UploadedFileInfo['status']) => {
    switch (status) {
      case 'success': return 'success';
      case 'error': return 'error';
      case 'uploading': return 'processing';
      case 'validating': return 'warning';
      default: return 'default';
    }
  }, []);

  // Get status text
  const getStatusText = useCallback((status: UploadedFileInfo['status']) => {
    switch (status) {
      case 'success': return 'Ready';
      case 'error': return 'Failed';
      case 'uploading': return 'Uploading';
      case 'validating': return 'Processing';
      default: return 'Unknown';
    }
  }, []);

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      {/* File Upload Area */}
      <Card>
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          style={{
            border: `2px dashed ${isDragging ? '#1890ff' : '#d9d9d9'}`,
            borderRadius: '8px',
            padding: '40px 20px',
            textAlign: 'center',
            backgroundColor: isDragging ? '#f0f8ff' : '#fafafa',
            transition: 'all 0.3s ease',
            cursor: disabled ? 'not-allowed' : 'pointer'
          }}
          onClick={() => !disabled && fileInputRef.current?.click()}
        >
          <InboxOutlined 
            style={{ 
              fontSize: '48px', 
              color: isDragging ? '#1890ff' : '#d9d9d9',
              marginBottom: '16px'
            }} 
          />
          
          <Title level={4} style={{ margin: '16px 0 8px 0' }}>
            {isDragging ? 'Drop files here' : 'Click or drag files to upload'}
          </Title>
          
          <Text type="secondary">
            Support for Excel files ({allowedFormats.join(', ')})<br />
            Maximum file size: {maxFileSize}MB
          </Text>
          
          <div style={{ marginTop: '16px' }}>
            <Button 
              type="primary" 
              icon={<UploadOutlined />}
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
            >
              Select Files
            </Button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple={multiple}
          accept={allowedFormats.join(',')}
          style={{ display: 'none' }}
          onChange={handleFileInputChange}
          disabled={disabled}
        />
      </Card>

      {/* Uploaded Files List */}
      {uploadedFiles.length > 0 && (
        <Card title="Uploaded Files" style={{ marginTop: '20px' }}>
          <List
            dataSource={uploadedFiles}
            renderItem={(file) => (
              <List.Item
                actions={[
                  <Button
                    type="text"
                    icon={<EyeOutlined />}
                    onClick={() => handlePreviewFile(file)}
                    disabled={file.status !== 'success'}
                  >
                    Preview
                  </Button>,
                  <Button
                    type="text"
                    icon={<ReloadOutlined />}
                    onClick={() => handleReplaceFile(file.id)}
                    disabled={disabled}
                  >
                    Replace
                  </Button>,
                  <Popconfirm
                    title="Are you sure you want to remove this file?"
                    onConfirm={() => handleRemoveFile(file.id)}
                    okText="Yes"
                    cancelText="No"
                  >
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      disabled={disabled}
                    >
                      Remove
                    </Button>
                  </Popconfirm>
                ]}
              >
                <List.Item.Meta
                  avatar={<FileExcelOutlined style={{ fontSize: '24px', color: '#52c41a' }} />}
                  title={
                    <Space>
                      <Text strong>{file.name}</Text>
                      <Tag color={getStatusColor(file.status)}>
                        {getStatusText(file.status)}
                      </Tag>
                    </Space>
                  }
                  description={
                    <div>
                      <Text type="secondary">
                        {formatFileSize(file.size)} • Uploaded {new Date(file.uploadedAt).toLocaleString()}
                      </Text>
                      
                      {file.metadata && (
                        <div style={{ marginTop: '4px' }}>
                          <Text type="secondary" style={{ fontSize: '12px' }}>
                            {file.metadata.totalRows?.toLocaleString()} rows • {file.metadata.totalColumns} columns
                            {file.metadata.sheets && ` • ${file.metadata.sheets.length} sheets`}
                          </Text>
                        </div>
                      )}
                      
                      {file.status === 'uploading' && (
                        <Progress 
                          percent={file.progress} 
                          size="small" 
                          style={{ marginTop: '8px' }}
                        />
                      )}
                      
                      {file.status === 'validating' && (
                        <div style={{ marginTop: '8px' }}>
                          <Spin size="small" /> <Text type="secondary">Processing file...</Text>
                        </div>
                      )}
                      
                      {file.validationErrors.length > 0 && (
                        <div style={{ marginTop: '8px' }}>
                          {file.validationErrors.map((error, index) => (
                            <Alert
                              key={index}
                              type="error"
                              size="small"
                              message={error.message}
                              description={error.details}
                              showIcon
                              style={{ marginBottom: '4px' }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        </Card>
      )}

      {/* File Preview Modal */}
      <Modal
        title={`Preview: ${previewFile?.name}`}
        open={previewModalVisible}
        onCancel={() => setPreviewModalVisible(false)}
        footer={null}
        width={800}
      >
        {previewFile && (
          <div>
            <Descriptions bordered size="small" style={{ marginBottom: '16px' }}>
              <Descriptions.Item label="File Size">
                {formatFileSize(previewFile.size)}
              </Descriptions.Item>
              <Descriptions.Item label="Upload Date">
                {new Date(previewFile.uploadedAt).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={getStatusColor(previewFile.status)}>
                  {getStatusText(previewFile.status)}
                </Tag>
              </Descriptions.Item>
              {previewFile.metadata?.totalRows && (
                <Descriptions.Item label="Total Rows">
                  {previewFile.metadata.totalRows.toLocaleString()}
                </Descriptions.Item>
              )}
              {previewFile.metadata?.totalColumns && (
                <Descriptions.Item label="Total Columns">
                  {previewFile.metadata.totalColumns}
                </Descriptions.Item>
              )}
              {previewFile.metadata?.sheets && (
                <Descriptions.Item label="Sheets">
                  {previewFile.metadata.sheets.join(', ')}
                </Descriptions.Item>
              )}
            </Descriptions>

            {previewFile.metadata?.previewData && (
              <div>
                <Title level={5}>Data Preview (First 5 rows)</Title>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      {previewFile.metadata.previewData.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {row.map((cell, cellIndex) => (
                            <td
                              key={cellIndex}
                              style={{
                                border: '1px solid #d9d9d9',
                                padding: '8px',
                                backgroundColor: rowIndex === 0 ? '#fafafa' : 'white',
                                fontWeight: rowIndex === 0 ? 'bold' : 'normal'
                              }}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default FileUpload;