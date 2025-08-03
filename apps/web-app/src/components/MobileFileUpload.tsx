/**
 * Mobile File Upload Component
 * 
 * Mobile-optimized file upload interface with touch-friendly interactions,
 * simplified UI, and responsive design for small screens.
 */

import React, { useState, useCallback, useRef } from 'react';
import {
  Card,
  Button,
  Progress,
  Alert,
  List,
  Typography,
  Space,
  Tag,
  Modal,
  message,
  Descriptions,
  Spin,
  Empty
} from 'antd';
import {
  InboxOutlined,
  UploadOutlined,
  DeleteOutlined,
  EyeOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  FileExcelOutlined,
  CameraOutlined,
  FolderOpenOutlined
} from '@ant-design/icons';
import { useResponsive } from '../hooks/useResponsive';

const { Title, Text } = Typography;

interface MobileFileUploadProps {
  onFileUploaded?: (fileInfo: any) => void;
  onFileRemoved?: (fileId: string) => void;
  maxFileSize?: number;
  allowedFormats?: string[];
  disabled?: boolean;
}

const MobileFileUpload: React.FC<MobileFileUploadProps> = ({
  onFileUploaded,
  onFileRemoved,
  maxFileSize = 100,
  allowedFormats = ['.xlsx', '.xls'],
  disabled = false
}) => {
  const responsive = useResponsive();
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewModalVisible, setPreviewModalVisible] = useState(false);
  const [previewFile, setPreviewFile] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle file selection
  const handleFileSelect = useCallback(async (files: FileList) => {
    if (files.length === 0) return;

    const file = files[0];
    
    // Validate file
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > maxFileSize) {
      message.error(`File size exceeds ${maxFileSize}MB limit`);
      return;
    }

    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!allowedFormats.includes(fileExtension)) {
      message.error(`File format not supported. Allowed: ${allowedFormats.join(', ')}`);
      return;
    }

    // Simulate upload
    setUploading(true);
    setUploadProgress(0);

    try {
      // Simulate progress
      for (let progress = 0; progress <= 100; progress += 10) {
        await new Promise(resolve => setTimeout(resolve, 200));
        setUploadProgress(progress);
      }

      // Create file info
      const fileInfo = {
        id: `file_${Date.now()}`,
        name: file.name,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        status: 'success',
        metadata: {
          sheets: ['Sheet1', 'Data'],
          totalRows: Math.floor(Math.random() * 5000) + 100,
          totalColumns: Math.floor(Math.random() * 20) + 5,
          previewData: [
            ['Name', 'Email', 'Age', 'City'],
            ['John Doe', 'john@example.com', '30', 'New York'],
            ['Jane Smith', 'jane@example.com', '25', 'London']
          ]
        }
      };

      setUploadedFiles(prev => [...prev, fileInfo]);
      
      if (onFileUploaded) {
        onFileUploaded(fileInfo);
      }

      message.success('File uploaded successfully');
    } catch (error) {
      message.error('Upload failed');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }, [maxFileSize, allowedFormats, onFileUploaded]);

  // Handle file input change
  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      handleFileSelect(files);
    }
    e.target.value = '';
  }, [handleFileSelect]);

  // Handle drag and drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (disabled || uploading) return;
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files);
    }
  }, [disabled, uploading, handleFileSelect]);

  // Remove file
  const handleRemoveFile = useCallback((fileId: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
    if (onFileRemoved) {
      onFileRemoved(fileId);
    }
    message.success('File removed');
  }, [onFileRemoved]);

  // Preview file
  const handlePreviewFile = useCallback((file: any) => {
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

  return (
    <div style={{ padding: responsive.isMobile ? '12px' : '16px' }}>
      {/* Upload Area */}
      <Card style={{ marginBottom: '16px' }}>
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          style={{
            border: '2px dashed #d9d9d9',
            borderRadius: '8px',
            padding: responsive.isMobile ? '24px 16px' : '32px 20px',
            textAlign: 'center',
            backgroundColor: '#fafafa',
            cursor: disabled || uploading ? 'not-allowed' : 'pointer',
            minHeight: responsive.isMobile ? '120px' : '160px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center'
          }}
          onClick={() => !disabled && !uploading && fileInputRef.current?.click()}
        >
          {uploading ? (
            <div>
              <Spin size="large" />
              <div style={{ marginTop: '16px' }}>
                <Text>Uploading...</Text>
                <Progress 
                  percent={uploadProgress} 
                  size="small" 
                  style={{ marginTop: '8px', maxWidth: '200px' }}
                />
              </div>
            </div>
          ) : (
            <>
              <InboxOutlined 
                style={{ 
                  fontSize: responsive.isMobile ? '36px' : '48px', 
                  color: '#d9d9d9',
                  marginBottom: '12px'
                }} 
              />
              
              <Title level={responsive.isMobile ? 5 : 4} style={{ margin: '8px 0' }}>
                Tap to upload or drag files here
              </Title>
              
              <Text type="secondary" style={{ fontSize: responsive.isMobile ? '12px' : '14px' }}>
                Excel files only ({allowedFormats.join(', ')})<br />
                Max size: {maxFileSize}MB
              </Text>
              
              <Space style={{ marginTop: '16px' }}>
                <Button 
                  type="primary" 
                  icon={<UploadOutlined />}
                  disabled={disabled || uploading}
                  size={responsive.isMobile ? 'middle' : 'large'}
                >
                  Choose File
                </Button>
                
                {responsive.isTouchDevice && (
                  <Button 
                    icon={<CameraOutlined />}
                    disabled={disabled || uploading}
                    size={responsive.isMobile ? 'middle' : 'large'}
                  >
                    Camera
                  </Button>
                )}
              </Space>
            </>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept={allowedFormats.join(',')}
          style={{ display: 'none' }}
          onChange={handleFileInputChange}
          disabled={disabled || uploading}
        />
      </Card>

      {/* Uploaded Files */}
      {uploadedFiles.length > 0 && (
        <Card title="Uploaded Files">
          <List
            dataSource={uploadedFiles}
            renderItem={(file) => (
              <List.Item
                style={{
                  padding: responsive.isMobile ? '12px 0' : '16px 0',
                  borderBottom: '1px solid #f0f0f0'
                }}
              >
                <div style={{ width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
                        <FileExcelOutlined style={{ color: '#52c41a', marginRight: '8px' }} />
                        <Text strong style={{ fontSize: responsive.isMobile ? '14px' : '16px' }}>
                          {file.name}
                        </Text>
                      </div>
                      
                      <div style={{ marginBottom: '8px' }}>
                        <Tag color="success" size="small">Ready</Tag>
                        <Text type="secondary" style={{ fontSize: '12px', marginLeft: '8px' }}>
                          {formatFileSize(file.size)}
                        </Text>
                      </div>
                      
                      {file.metadata && (
                        <Text type="secondary" style={{ fontSize: '11px' }}>
                          {file.metadata.totalRows?.toLocaleString()} rows • {file.metadata.totalColumns} columns
                        </Text>
                      )}
                    </div>
                    
                    <Space size="small">
                      <Button
                        type="text"
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => handlePreviewFile(file)}
                      />
                      <Button
                        type="text"
                        size="small"
                        icon={<DeleteOutlined />}
                        onClick={() => handleRemoveFile(file.id)}
                        danger
                      />
                    </Space>
                  </div>
                </div>
              </List.Item>
            )}
          />
        </Card>
      )}

      {/* Empty State */}
      {uploadedFiles.length === 0 && !uploading && (
        <Card>
          <Empty
            image={<FolderOpenOutlined style={{ fontSize: '48px', color: '#d9d9d9' }} />}
            description={
              <div>
                <Text type="secondary">No files uploaded yet</Text>
                <br />
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  Upload an Excel file to get started
                </Text>
              </div>
            }
          />
        </Card>
      )}

      {/* File Preview Modal */}
      <Modal
        title={previewFile?.name}
        open={previewModalVisible}
        onCancel={() => setPreviewModalVisible(false)}
        footer={null}
        width={responsive.isMobile ? '95%' : 600}
        style={responsive.isMobile ? { top: 20 } : {}}
      >
        {previewFile && (
          <div>
            <Descriptions 
              bordered 
              size="small" 
              column={responsive.isMobile ? 1 : 2}
              style={{ marginBottom: '16px' }}
            >
              <Descriptions.Item label="File Size">
                {formatFileSize(previewFile.size)}
              </Descriptions.Item>
              <Descriptions.Item label="Upload Date">
                {new Date(previewFile.uploadedAt).toLocaleDateString()}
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
            </Descriptions>

            {previewFile.metadata?.previewData && (
              <div>
                <Title level={5}>Data Preview</Title>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                    <tbody>
                      {previewFile.metadata.previewData.map((row: any[], rowIndex: number) => (
                        <tr key={rowIndex}>
                          {row.map((cell: any, cellIndex: number) => (
                            <td
                              key={cellIndex}
                              style={{
                                border: '1px solid #d9d9d9',
                                padding: '6px',
                                backgroundColor: rowIndex === 0 ? '#fafafa' : 'white',
                                fontWeight: rowIndex === 0 ? 'bold' : 'normal',
                                minWidth: '80px'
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

export default MobileFileUpload;