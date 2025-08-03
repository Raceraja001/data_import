/**
 * Mobile Progress Tracker Component
 * 
 * Mobile-optimized progress tracking component with simplified UI,
 * touch-friendly interactions, and responsive design for small screens.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  Progress,
  Alert,
  List,
  Badge,
  Typography,
  Space,
  Button,
  Collapse,
  Tag,
  Statistic,
  Row,
  Col,
  Modal,
  Spin
} from 'antd';
import {
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  LoadingOutlined,
  InfoCircleOutlined,
  WarningOutlined,
  CloseCircleOutlined,
  EyeOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import { useResponsive } from '../hooks/useResponsive';

const { Title, Text } = Typography;
const { Panel } = Collapse;

interface MobileProgressTrackerProps {
  sessionId: string;
  authToken: string;
  onComplete?: (success: boolean, summary?: Record<string, any>) => void;
  onError?: (error: string) => void;
}

interface ProgressUpdate {
  session_id: string;
  stage: string;
  percentage: number;
  message: string;
  timestamp: string;
  processed_rows?: number;
  total_rows?: number;
  errors_count: number;
  warnings_count: number;
}

interface ErrorNotification {
  session_id: string;
  error_type: string;
  error_message: string;
  timestamp: string;
  row_index?: number;
  column_name?: string;
  severity: 'error' | 'warning' | 'info';
}

const MobileProgressTracker: React.FC<MobileProgressTrackerProps> = ({
  sessionId,
  authToken,
  onComplete,
  onError
}) => {
  const responsive = useResponsive();
  const [progress, setProgress] = useState<ProgressUpdate | null>(null);
  const [errors, setErrors] = useState<ErrorNotification[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [completionData, setCompletionData] = useState<any>(null);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [websocket, setWebsocket] = useState<WebSocket | null>(null);

  // Mock progress data for demonstration
  useEffect(() => {
    // Simulate progress updates
    const mockProgress: ProgressUpdate = {
      session_id: sessionId,
      stage: 'importing',
      percentage: 75,
      message: 'Processing data rows...',
      timestamp: new Date().toISOString(),
      processed_rows: 3750,
      total_rows: 5000,
      errors_count: 25,
      warnings_count: 5
    };

    const mockErrors: ErrorNotification[] = [
      {
        session_id: sessionId,
        error_type: 'validation_error',
        error_message: 'Invalid email format',
        timestamp: new Date().toISOString(),
        row_index: 150,
        column_name: 'email',
        severity: 'error'
      },
      {
        session_id: sessionId,
        error_type: 'data_warning',
        error_message: 'Missing phone number',
        timestamp: new Date().toISOString(),
        row_index: 200,
        column_name: 'phone',
        severity: 'warning'
      }
    ];

    setProgress(mockProgress);
    setErrors(mockErrors);
    setIsConnected(true);
  }, [sessionId]);

  const getStageIcon = (stage: string) => {
    if (isCompleted) {
      return completionData?.success ? <CheckCircleOutlined /> : <CloseCircleOutlined />;
    }
    return <LoadingOutlined spin />;
  };

  const getStageColor = (stage: string) => {
    if (isCompleted) {
      return completionData?.success ? 'success' : 'exception';
    }
    return 'active';
  };

  const formatStage = (stage: string) => {
    return stage.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'N/A';
    
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    
    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }
    return `${remainingSeconds}s`;
  };

  const getErrorIcon = (severity: string) => {
    switch (severity) {
      case 'error': return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />;
      case 'warning': return <WarningOutlined style={{ color: '#faad14' }} />;
      default: return <InfoCircleOutlined style={{ color: '#1890ff' }} />;
    }
  };

  return (
    <div style={{ padding: responsive.isMobile ? '12px' : '16px' }}>
      {/* Connection Status */}
      <Card size="small" style={{ marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Badge 
              status={isConnected ? 'processing' : 'error'} 
              text={isConnected ? 'Connected' : 'Disconnected'}
            />
          </div>
          <Button 
            type="text" 
            size="small" 
            icon={<ReloadOutlined />}
            onClick={() => window.location.reload()}
          >
            Refresh
          </Button>
        </div>
      </Card>

      {/* Main Progress Card */}
      <Card style={{ marginBottom: '12px' }}>
        {progress ? (
          <div>
            {/* Stage Header */}
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              marginBottom: '16px',
              padding: '12px',
              backgroundColor: '#f0f8ff',
              borderRadius: '6px'
            }}>
              <div style={{ marginRight: '12px' }}>
                {getStageIcon(progress.stage)}
              </div>
              <div style={{ flex: 1 }}>
                <Title level={5} style={{ margin: 0, fontSize: '16px' }}>
                  {formatStage(progress.stage)}
                </Title>
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  {progress.message}
                </Text>
              </div>
            </div>

            {/* Progress Bar */}
            <div style={{ marginBottom: '16px' }}>
              <Progress
                percent={Math.round(progress.percentage)}
                status={getStageColor(progress.stage)}
                strokeWidth={responsive.isMobile ? 8 : 6}
                format={(percent) => (
                  <span style={{ fontSize: responsive.isMobile ? '14px' : '12px' }}>
                    {percent}%
                  </span>
                )}
              />
            </div>

            {/* Statistics */}
            <Row gutter={[8, 8]}>
              {progress.processed_rows !== undefined && progress.total_rows !== undefined && (
                <Col span={12}>
                  <Card size="small" style={{ textAlign: 'center' }}>
                    <Statistic
                      title="Rows"
                      value={progress.processed_rows}
                      suffix={`/ ${progress.total_rows.toLocaleString()}`}
                      valueStyle={{ fontSize: '14px' }}
                    />
                  </Card>
                </Col>
              )}
              
              <Col span={6}>
                <Card size="small" style={{ textAlign: 'center' }}>
                  <Statistic
                    title="Errors"
                    value={progress.errors_count}
                    valueStyle={{ 
                      fontSize: '14px',
                      color: progress.errors_count > 0 ? '#ff4d4f' : '#52c41a'
                    }}
                  />
                </Card>
              </Col>
              
              <Col span={6}>
                <Card size="small" style={{ textAlign: 'center' }}>
                  <Statistic
                    title="Warnings"
                    value={progress.warnings_count}
                    valueStyle={{ 
                      fontSize: '14px',
                      color: progress.warnings_count > 0 ? '#faad14' : '#52c41a'
                    }}
                  />
                </Card>
              </Col>
            </Row>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <Spin size="large" />
            <div style={{ marginTop: '16px' }}>
              <Text>Initializing import process...</Text>
            </div>
          </div>
        )}
      </Card>

      {/* Completion Status */}
      {isCompleted && completionData && (
        <Alert
          type={completionData.success ? 'success' : 'error'}
          message={completionData.success ? 'Import Completed!' : 'Import Failed'}
          description={
            <div style={{ marginTop: '8px' }}>
              <Row gutter={[8, 8]}>
                <Col span={12}>
                  <Text strong>Total: </Text>
                  <Text>{completionData.total_rows?.toLocaleString()}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>Valid: </Text>
                  <Text>{completionData.valid_rows?.toLocaleString()}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>Invalid: </Text>
                  <Text>{completionData.invalid_rows?.toLocaleString()}</Text>
                </Col>
                <Col span={12}>
                  <Text strong>Duration: </Text>
                  <Text>{formatDuration(completionData.duration_seconds)}</Text>
                </Col>
              </Row>
            </div>
          }
          showIcon
          style={{ marginBottom: '12px' }}
        />
      )}

      {/* Errors and Warnings */}
      {errors.length > 0 && (
        <Card 
          title={
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Issues ({errors.length})</span>
              <Button 
                type="text" 
                size="small" 
                icon={<EyeOutlined />}
                onClick={() => setDetailsModalVisible(true)}
              >
                View All
              </Button>
            </div>
          }
          size="small"
        >
          <Collapse ghost>
            <Panel 
              header={
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <Badge count={errors.filter(e => e.severity === 'error').length} />
                  <Text style={{ marginLeft: '8px' }}>Errors</Text>
                </div>
              } 
              key="errors"
            >
              <List
                size="small"
                dataSource={errors.filter(e => e.severity === 'error').slice(0, 3)}
                renderItem={(error) => (
                  <List.Item style={{ padding: '8px 0' }}>
                    <div style={{ width: '100%' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start' }}>
                        {getErrorIcon(error.severity)}
                        <div style={{ marginLeft: '8px', flex: 1 }}>
                          <Text style={{ fontSize: '13px' }}>{error.error_message}</Text>
                          {error.row_index !== undefined && (
                            <div>
                              <Text type="secondary" style={{ fontSize: '11px' }}>
                                Row {error.row_index + 1}
                                {error.column_name && `, Column: ${error.column_name}`}
                              </Text>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </List.Item>
                )}
              />
              {errors.filter(e => e.severity === 'error').length > 3 && (
                <Text type="secondary" style={{ fontSize: '11px' }}>
                  +{errors.filter(e => e.severity === 'error').length - 3} more errors
                </Text>
              )}
            </Panel>
            
            {errors.some(e => e.severity === 'warning') && (
              <Panel 
                header={
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <Badge count={errors.filter(e => e.severity === 'warning').length} />
                    <Text style={{ marginLeft: '8px' }}>Warnings</Text>
                  </div>
                } 
                key="warnings"
              >
                <List
                  size="small"
                  dataSource={errors.filter(e => e.severity === 'warning').slice(0, 3)}
                  renderItem={(error) => (
                    <List.Item style={{ padding: '8px 0' }}>
                      <div style={{ width: '100%' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start' }}>
                          {getErrorIcon(error.severity)}
                          <div style={{ marginLeft: '8px', flex: 1 }}>
                            <Text style={{ fontSize: '13px' }}>{error.error_message}</Text>
                            {error.row_index !== undefined && (
                              <div>
                                <Text type="secondary" style={{ fontSize: '11px' }}>
                                  Row {error.row_index + 1}
                                  {error.column_name && `, Column: ${error.column_name}`}
                                </Text>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </List.Item>
                  )}
                />
              </Panel>
            )}
          </Collapse>
        </Card>
      )}

      {/* Details Modal */}
      <Modal
        title="Import Details"
        open={detailsModalVisible}
        onCancel={() => setDetailsModalVisible(false)}
        footer={null}
        width={responsive.isMobile ? '95%' : 600}
        style={responsive.isMobile ? { top: 20 } : {}}
      >
        <List
          dataSource={errors}
          renderItem={(error) => (
            <List.Item>
              <List.Item.Meta
                avatar={getErrorIcon(error.severity)}
                title={
                  <div>
                    <Text>{error.error_message}</Text>
                    <Tag 
                      size="small" 
                      color={error.severity === 'error' ? 'red' : 'orange'}
                      style={{ marginLeft: '8px' }}
                    >
                      {error.severity.toUpperCase()}
                    </Tag>
                  </div>
                }
                description={
                  <div>
                    <Text type="secondary" style={{ fontSize: '12px' }}>
                      {new Date(error.timestamp).toLocaleString()}
                    </Text>
                    {error.row_index !== undefined && (
                      <div>
                        <Text type="secondary" style={{ fontSize: '12px' }}>
                          Row {error.row_index + 1}
                          {error.column_name && `, Column: ${error.column_name}`}
                        </Text>
                      </div>
                    )}
                  </div>
                }
              />
            </List.Item>
          )}
        />
      </Modal>
    </div>
  );
};

export default MobileProgressTracker;