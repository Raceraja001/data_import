/**
 * File Upload Page
 * 
 * Main page for file upload functionality with integrated
 * upload interface, progress tracking, and file management.
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  Layout,
  Card,
  Steps,
  Button,
  Space,
  Typography,
  Alert,
  Divider,
  Row,
  Col,
  Statistic,
  Tag,
  List,
  Modal,
  message
} from 'antd';
import {
  UploadOutlined,
  SettingOutlined,
  PlayCircleOutlined,
  CheckCircleOutlined,
  FileExcelOutlined,
  InfoCircleOutlined
} from '@ant-design/icons';

import FileUpload from '../components/FileUpload';
import ProgressTracker from '../components/ProgressTracker';
import { useFileUpload } from '../hooks/useFileUpload';

const { Content } = Layout;
const { Title, Text, Paragraph } = Typography;
const { Step } = Steps;

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
  metadata?: {
    sheets: string[];
    totalRows: number;
    totalColumns: number;
    previewData: any[][];
    columnInfo: Array<{
      name: string;
      dataType: string;
      sampleValues: any[];
      nullCount: number;
      uniqueCount: number;
    }>;
  };
}

interface ImportSession {
  id: string;
  status: string;
  createdAt: string;
  fileName?: string;
  progress: number;
}

const FileUploadPage: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<UploadedFile | null>(null);
  const [importSession, setImportSession] = useState<ImportSession | null>(null);
  const [showProgressTracker, setShowProgressTracker] = useState(false);
  const [helpModalVisible, setHelpModalVisible] = useState(false);

  const { uploadFile, isUploading, progress, error, reset } = useFileUpload({
    onSuccess: (result) => {
      if (result.success && result.fileId) {
        const newFile: UploadedFile = {
          id: result.fileId,
          name: result.fileName || 'Unknown',
          size: 0, // Would be provided by the API
          uploadedAt: new Date().toISOString(),
          metadata: result.metadata
        };
        
        setUploadedFiles(prev => [...prev, newFile]);
        setSelectedFile(newFile);
        setCurrentStep(1);
      }
    },
    onError: (error) => {
      message.error(`Upload failed: ${error}`);
    }
  });

  // Handle file upload from FileUpload component
  const handleFileUploaded = useCallback((fileInfo: any) => {
    const newFile: UploadedFile = {
      id: fileInfo.id,
      name: fileInfo.name,
      size: fileInfo.size,
      uploadedAt: fileInfo.uploadedAt,
      metadata: fileInfo.metadata
    };
    
    setUploadedFiles(prev => [...prev, newFile]);
    setSelectedFile(newFile);
    setCurrentStep(1);
  }, []);

  // Handle file removal
  const handleFileRemoved = useCallback((fileId: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== fileId));
    if (selectedFile?.id === fileId) {
      setSelectedFile(null);
      setCurrentStep(0);
    }
  }, [selectedFile]);

  // Handle file replacement
  const handleFileReplaced = useCallback((oldFileId: string, newFileInfo: any) => {
    const newFile: UploadedFile = {
      id: newFileInfo.id,
      name: newFileInfo.name,
      size: newFileInfo.size,
      uploadedAt: newFileInfo.uploadedAt,
      metadata: newFileInfo.metadata
    };
    
    setUploadedFiles(prev => prev.map(f => f.id === oldFileId ? newFile : f));
    if (selectedFile?.id === oldFileId) {
      setSelectedFile(newFile);
    }
  }, [selectedFile]);

  // Start import process
  const handleStartImport = useCallback(() => {
    if (!selectedFile) {
      message.error('Please select a file to import');
      return;
    }

    // Create import session
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newSession: ImportSession = {
      id: sessionId,
      status: 'created',
      createdAt: new Date().toISOString(),
      fileName: selectedFile.name,
      progress: 0
    };

    setImportSession(newSession);
    setCurrentStep(2);
    setShowProgressTracker(true);
  }, [selectedFile]);

  // Handle import completion
  const handleImportComplete = useCallback((success: boolean, summary?: Record<string, any>) => {
    if (success) {
      setCurrentStep(3);
      message.success('Import completed successfully!');
    } else {
      message.error('Import failed. Please check the errors and try again.');
    }
    setShowProgressTracker(false);
  }, []);

  // Reset the process
  const handleReset = useCallback(() => {
    setCurrentStep(0);
    setSelectedFile(null);
    setImportSession(null);
    setShowProgressTracker(false);
    reset();
  }, [reset]);

  // Format file size
  const formatFileSize = useCallback((bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }, []);

  const steps = [
    {
      title: 'Upload File',
      description: 'Select and upload your Excel file',
      icon: <UploadOutlined />
    },
    {
      title: 'Configure Import',
      description: 'Review file details and configure import settings',
      icon: <SettingOutlined />
    },
    {
      title: 'Import Data',
      description: 'Monitor the import process in real-time',
      icon: <PlayCircleOutlined />
    },
    {
      title: 'Complete',
      description: 'Import completed successfully',
      icon: <CheckCircleOutlined />
    }
  ];

  return (
    <Layout style={{ minHeight: '100vh', backgroundColor: '#f0f2f5' }}>
      <Content style={{ padding: '24px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          {/* Header */}
          <div style={{ marginBottom: '24px' }}>
            <Title level={2}>
              <FileExcelOutlined style={{ marginRight: '12px', color: '#52c41a' }} />
              Data Import Tool
            </Title>
            <Paragraph type="secondary">
              Upload Excel files and import data into your database with real-time progress tracking.
            </Paragraph>
          </div>

          {/* Help Button */}
          <div style={{ marginBottom: '24px', textAlign: 'right' }}>
            <Button 
              icon={<InfoCircleOutlined />} 
              onClick={() => setHelpModalVisible(true)}
            >
              Help & Guidelines
            </Button>
          </div>

          {/* Progress Steps */}
          <Card style={{ marginBottom: '24px' }}>
            <Steps current={currentStep} items={steps} />
          </Card>

          {/* Main Content */}
          <Row gutter={[24, 24]}>
            <Col xs={24} lg={16}>
              {/* Step 0: File Upload */}
              {currentStep === 0 && (
                <div>
                  <FileUpload
                    onFileUploaded={handleFileUploaded}
                    onFileRemoved={handleFileRemoved}
                    onFileReplaced={handleFileReplaced}
                    maxFileSize={100}
                    allowedFormats={['.xlsx', '.xls']}
                    multiple={false}
                  />
                  
                  {error && (
                    <Alert
                      type="error"
                      message="Upload Error"
                      description={error}
                      style={{ marginTop: '16px' }}
                      closable
                      onClose={reset}
                    />
                  )}
                </div>
              )}

              {/* Step 1: Configure Import */}
              {currentStep === 1 && selectedFile && (
                <Card title="File Details & Import Configuration">
                  <Row gutter={[16, 16]}>
                    <Col xs={24} md={12}>
                      <Statistic
                        title="File Name"
                        value={selectedFile.name}
                        valueStyle={{ fontSize: '16px' }}
                      />
                    </Col>
                    <Col xs={24} md={12}>
                      <Statistic
                        title="File Size"
                        value={formatFileSize(selectedFile.size)}
                        valueStyle={{ fontSize: '16px' }}
                      />
                    </Col>
                    {selectedFile.metadata && (
                      <>
                        <Col xs={24} md={8}>
                          <Statistic
                            title="Total Rows"
                            value={selectedFile.metadata.totalRows.toLocaleString()}
                            valueStyle={{ fontSize: '16px' }}
                          />
                        </Col>
                        <Col xs={24} md={8}>
                          <Statistic
                            title="Total Columns"
                            value={selectedFile.metadata.totalColumns}
                            valueStyle={{ fontSize: '16px' }}
                          />
                        </Col>
                        <Col xs={24} md={8}>
                          <Statistic
                            title="Sheets"
                            value={selectedFile.metadata.sheets.length}
                            valueStyle={{ fontSize: '16px' }}
                          />
                        </Col>
                      </>
                    )}
                  </Row>

                  {selectedFile.metadata?.sheets && (
                    <div style={{ marginTop: '24px' }}>
                      <Title level={5}>Available Sheets</Title>
                      <Space wrap>
                        {selectedFile.metadata.sheets.map((sheet, index) => (
                          <Tag key={index} color="blue">{sheet}</Tag>
                        ))}
                      </Space>
                    </div>
                  )}

                  {selectedFile.metadata?.columnInfo && (
                    <div style={{ marginTop: '24px' }}>
                      <Title level={5}>Column Information</Title>
                      <List
                        size="small"
                        dataSource={selectedFile.metadata.columnInfo.slice(0, 10)}
                        renderItem={(column) => (
                          <List.Item>
                            <List.Item.Meta
                              title={column.name}
                              description={
                                <Space>
                                  <Tag color="green">{column.dataType}</Tag>
                                  <Text type="secondary">
                                    {column.uniqueCount} unique values
                                  </Text>
                                  {column.nullCount > 0 && (
                                    <Text type="secondary">
                                      {column.nullCount} null values
                                    </Text>
                                  )}
                                </Space>
                              }
                            />
                          </List.Item>
                        )}
                      />
                      {selectedFile.metadata.columnInfo.length > 10 && (
                        <Text type="secondary">
                          Showing first 10 of {selectedFile.metadata.columnInfo.length} columns
                        </Text>
                      )}
                    </div>
                  )}

                  <Divider />

                  <Space>
                    <Button onClick={() => setCurrentStep(0)}>
                      Back to Upload
                    </Button>
                    <Button 
                      type="primary" 
                      onClick={handleStartImport}
                      icon={<PlayCircleOutlined />}
                    >
                      Start Import
                    </Button>
                  </Space>
                </Card>
              )}

              {/* Step 2: Import Progress */}
              {currentStep === 2 && importSession && showProgressTracker && (
                <ProgressTracker
                  sessionId={importSession.id}
                  authToken={localStorage.getItem('authToken') || ''}
                  onComplete={handleImportComplete}
                  onError={(error) => message.error(error)}
                />
              )}

              {/* Step 3: Completion */}
              {currentStep === 3 && (
                <Card>
                  <div style={{ textAlign: 'center', padding: '40px' }}>
                    <CheckCircleOutlined 
                      style={{ fontSize: '64px', color: '#52c41a', marginBottom: '16px' }} 
                    />
                    <Title level={3}>Import Completed Successfully!</Title>
                    <Paragraph>
                      Your data has been imported successfully. You can now proceed to
                      analyze your data or start a new import.
                    </Paragraph>
                    
                    <Space size="large" style={{ marginTop: '24px' }}>
                      <Button type="primary" onClick={handleReset}>
                        Import Another File
                      </Button>
                      <Button onClick={() => window.location.href = '/dashboard'}>
                        Go to Dashboard
                      </Button>
                    </Space>
                  </div>
                </Card>
              )}
            </Col>

            {/* Sidebar */}
            <Col xs={24} lg={8}>
              <Card title="Import Guidelines" size="small">
                <List
                  size="small"
                  dataSource={[
                    'Supported formats: .xlsx, .xls',
                    'Maximum file size: 100MB',
                    'First row should contain column headers',
                    'Avoid merged cells in data area',
                    'Remove empty rows and columns',
                    'Use consistent data formats'
                  ]}
                  renderItem={(item) => (
                    <List.Item>
                      <Text style={{ fontSize: '13px' }}>• {item}</Text>
                    </List.Item>
                  )}
                />
              </Card>

              {uploadedFiles.length > 0 && (
                <Card title="Recent Uploads" size="small" style={{ marginTop: '16px' }}>
                  <List
                    size="small"
                    dataSource={uploadedFiles.slice(-5)}
                    renderItem={(file) => (
                      <List.Item
                        actions={[
                          <Button
                            type="link"
                            size="small"
                            onClick={() => {
                              setSelectedFile(file);
                              setCurrentStep(1);
                            }}
                          >
                            Select
                          </Button>
                        ]}
                      >
                        <List.Item.Meta
                          title={<Text style={{ fontSize: '13px' }}>{file.name}</Text>}
                          description={
                            <Text type="secondary" style={{ fontSize: '12px' }}>
                              {new Date(file.uploadedAt).toLocaleDateString()}
                            </Text>
                          }
                        />
                      </List.Item>
                    )}
                  />
                </Card>
              )}
            </Col>
          </Row>
        </div>

        {/* Help Modal */}
        <Modal
          title="Import Guidelines & Help"
          open={helpModalVisible}
          onCancel={() => setHelpModalVisible(false)}
          footer={[
            <Button key="close" onClick={() => setHelpModalVisible(false)}>
              Close
            </Button>
          ]}
          width={600}
        >
          <div>
            <Title level={4}>File Requirements</Title>
            <List
              dataSource={[
                'File format must be .xlsx or .xls',
                'Maximum file size is 100MB',
                'File should contain structured data with headers',
                'Avoid special characters in file names'
              ]}
              renderItem={(item) => <List.Item>• {item}</List.Item>}
            />

            <Title level={4}>Data Preparation Tips</Title>
            <List
              dataSource={[
                'Place column headers in the first row',
                'Remove empty rows and columns',
                'Avoid merged cells in the data area',
                'Use consistent date formats (YYYY-MM-DD recommended)',
                'Remove special formatting that might interfere with data parsing'
              ]}
              renderItem={(item) => <List.Item>• {item}</List.Item>}
            />

            <Title level={4}>Import Process</Title>
            <List
              dataSource={[
                'Upload your Excel file using drag-and-drop or file selection',
                'Review the file details and column information',
                'Configure import settings if needed',
                'Monitor the import progress in real-time',
                'Review the import results and handle any errors'
              ]}
              renderItem={(item) => <List.Item>• {item}</List.Item>}
            />
          </div>
        </Modal>
      </Content>
    </Layout>
  );
};

export default FileUploadPage;