/**
 * Progress Tracker Component
 * 
 * Real-time progress tracking component that connects to WebSocket
 * for live updates during ETL operations.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Progress, Card, Alert, List, Badge, Typography, Space, Spin } from 'antd';
import { CheckCircleOutlined, ExclamationCircleOutlined, LoadingOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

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
  current_batch?: number;
  total_batches?: number;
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

interface CompletionNotification {
  session_id: string;
  success: boolean;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  duration_seconds?: number;
  summary?: Record<string, any>;
}

interface ProgressTrackerProps {
  sessionId: string;
  authToken: string;
  onComplete?: (success: boolean, summary?: Record<string, any>) => void;
  onError?: (error: string) => void;
}

const ProgressTracker: React.FC<ProgressTrackerProps> = ({
  sessionId,
  authToken,
  onComplete,
  onError
}) => {
  const [progress, setProgress] = useState<ProgressUpdate | null>(null);
  const [errors, setErrors] = useState<ErrorNotification[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [completionData, setCompletionData] = useState<CompletionNotification | null>(null);
  const [websocket, setWebsocket] = useState<WebSocket | null>(null);

  const connectWebSocket = useCallback(() => {
    const wsUrl = `ws://localhost:8001/api/v1/websocket/ws/session/${sessionId}?token=${authToken}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('WebSocket connected');
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        
        switch (message.type) {
          case 'progress_update':
            setProgress(message.data);
            break;
            
          case 'error_notification':
            setErrors(prev => [...prev, message.data]);
            break;
            
          case 'completion_notification':
            setCompletionData(message.data);
            setIsCompleted(true);
            if (onComplete) {
              onComplete(message.data.success, message.data.summary);
            }
            break;
            
          case 'connection_ack':
            console.log('WebSocket connection acknowledged');
            break;
            
          default:
            console.log('Unknown message type:', message.type);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    ws.onclose = (event) => {
      console.log('WebSocket disconnected:', event.code, event.reason);
      setIsConnected(false);
      
      // Attempt to reconnect if not completed and not a normal closure
      if (!isCompleted && event.code !== 1000) {
        setTimeout(() => {
          connectWebSocket();
        }, 3000);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      if (onError) {
        onError('WebSocket connection error');
      }
    };

    setWebsocket(ws);
  }, [sessionId, authToken, isCompleted, onComplete, onError]);

  useEffect(() => {
    connectWebSocket();

    return () => {
      if (websocket) {
        websocket.close();
      }
    };
  }, [connectWebSocket]);

  const getStageIcon = (stage: string) => {
    if (isCompleted) {
      return completionData?.success ? <CheckCircleOutlined /> : <ExclamationCircleOutlined />;
    }
    return <LoadingOutlined spin />;
  };

  const getStageColor = (stage: string) => {
    if (isCompleted) {
      return completionData?.success ? 'success' : 'exception';
    }
    return 'active';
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

  const formatStage = (stage: string) => {
    return stage.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '20px' }}>
      <Card>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          {/* Connection Status */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Title level={4}>Import Progress</Title>
            <Badge 
              status={isConnected ? 'processing' : 'error'} 
              text={isConnected ? 'Connected' : 'Disconnected'} 
            />
          </div>

          {/* Progress Bar */}
          {progress && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
                {getStageIcon(progress.stage)}
                <Text strong style={{ marginLeft: 8 }}>
                  {formatStage(progress.stage)}
                </Text>
              </div>
              
              <Progress
                percent={Math.round(progress.percentage)}
                status={getStageColor(progress.stage)}
                strokeColor={
                  isCompleted 
                    ? (completionData?.success ? '#52c41a' : '#ff4d4f')
                    : undefined
                }
              />
              
              <Text type="secondary" style={{ fontSize: '12px' }}>
                {progress.message}
              </Text>
            </div>
          )}

          {/* Progress Details */}
          {progress && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
              {progress.processed_rows !== undefined && progress.total_rows !== undefined && (
                <div>
                  <Text type="secondary">Rows Processed</Text>
                  <div>
                    <Text strong>{progress.processed_rows.toLocaleString()}</Text>
                    <Text type="secondary"> / {progress.total_rows.toLocaleString()}</Text>
                  </div>
                </div>
              )}
              
              {progress.current_batch !== undefined && progress.total_batches !== undefined && (
                <div>
                  <Text type="secondary">Batch Progress</Text>
                  <div>
                    <Text strong>{progress.current_batch}</Text>
                    <Text type="secondary"> / {progress.total_batches}</Text>
                  </div>
                </div>
              )}
              
              <div>
                <Text type="secondary">Errors</Text>
                <div>
                  <Text strong style={{ color: progress.errors_count > 0 ? '#ff4d4f' : undefined }}>
                    {progress.errors_count}
                  </Text>
                </div>
              </div>
              
              <div>
                <Text type="secondary">Warnings</Text>
                <div>
                  <Text strong style={{ color: progress.warnings_count > 0 ? '#faad14' : undefined }}>
                    {progress.warnings_count}
                  </Text>
                </div>
              </div>
            </div>
          )}

          {/* Completion Summary */}
          {isCompleted && completionData && (
            <Alert
              type={completionData.success ? 'success' : 'error'}
              message={completionData.success ? 'Import Completed Successfully' : 'Import Failed'}
              description={
                <div>
                  <p>
                    <strong>Total Rows:</strong> {completionData.total_rows.toLocaleString()}<br />
                    <strong>Valid Rows:</strong> {completionData.valid_rows.toLocaleString()}<br />
                    <strong>Invalid Rows:</strong> {completionData.invalid_rows.toLocaleString()}<br />
                    <strong>Duration:</strong> {formatDuration(completionData.duration_seconds)}
                  </p>
                  {completionData.summary?.error && (
                    <p><strong>Error:</strong> {completionData.summary.error}</p>
                  )}
                </div>
              }
              showIcon
            />
          )}

          {/* Error List */}
          {errors.length > 0 && (
            <div>
              <Title level={5}>Errors & Warnings</Title>
              <List
                size="small"
                dataSource={errors.slice(-10)} // Show last 10 errors
                renderItem={(error) => (
                  <List.Item>
                    <div style={{ width: '100%' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Badge 
                          status={error.severity === 'error' ? 'error' : 'warning'} 
                          text={error.error_type}
                        />
                        <Text type="secondary" style={{ fontSize: '12px' }}>
                          {new Date(error.timestamp).toLocaleTimeString()}
                        </Text>
                      </div>
                      <Text style={{ fontSize: '13px' }}>{error.error_message}</Text>
                      {(error.row_index !== undefined || error.column_name) && (
                        <div>
                          <Text type="secondary" style={{ fontSize: '12px' }}>
                            {error.row_index !== undefined && `Row ${error.row_index + 1}`}
                            {error.row_index !== undefined && error.column_name && ', '}
                            {error.column_name && `Column: ${error.column_name}`}
                          </Text>
                        </div>
                      )}
                    </div>
                  </List.Item>
                )}
              />
              {errors.length > 10 && (
                <Text type="secondary" style={{ fontSize: '12px' }}>
                  Showing last 10 of {errors.length} errors/warnings
                </Text>
              )}
            </div>
          )}

          {/* Loading State */}
          {!progress && !isCompleted && (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <Spin size="large" />
              <div style={{ marginTop: '16px' }}>
                <Text>Initializing import process...</Text>
              </div>
            </div>
          )}
        </Space>
      </Card>
    </div>
  );
};

export default ProgressTracker;