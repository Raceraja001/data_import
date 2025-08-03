/**
 * Import Monitoring Page
 * 
 * Main page for monitoring import sessions with comprehensive dashboard,
 * real-time updates, error management, and analytics.
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  Layout,
  Card,
  Tabs,
  Button,
  Space,
  Typography,
  Alert,
  Row,
  Col,
  Statistic,
  Badge,
  message,
  Modal,
  List,
  Tag,
  Tooltip
} from 'antd';
import {
  DashboardOutlined,
  ReloadOutlined,
  SettingOutlined,
  ExportOutlined,
  BellOutlined,
  InfoCircleOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  StopOutlined
} from '@ant-design/icons';

import ImportDashboard from '../components/ImportDashboard';
import ProgressTracker from '../components/ProgressTracker';

const { Content, Sider } = Layout;
const { Title, Text, Paragraph } = Typography;
const { TabPane } = Tabs;

interface ActiveSession {
  id: string;
  fileName: string;
  status: string;
  progress: number;
  startTime: string;
}

interface SystemAlert {
  id: string;
  type: 'info' | 'warning' | 'error';
  message: string;
  timestamp: string;
  read: boolean;
}

const ImportMonitoringPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [systemAlerts, setSystemAlerts] = useState<SystemAlert[]>([]);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [notificationsVisible, setNotificationsVisible] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(5000);

  // Mock active sessions
  const mockActiveSessions: ActiveSession[] = [
    {
      id: 'session_active_1',
      fileName: 'customers_q4.xlsx',
      status: 'importing',
      progress: 65,
      startTime: '2024-01-15T11:00:00Z'
    },
    {
      id: 'session_active_2',
      fileName: 'inventory_update.xlsx',
      status: 'validating',
      progress: 30,
      startTime: '2024-01-15T11:15:00Z'
    }
  ];

  // Mock system alerts
  const mockSystemAlerts: SystemAlert[] = [
    {
      id: 'alert_1',
      type: 'warning',
      message: 'High error rate detected in recent imports',
      timestamp: '2024-01-15T11:30:00Z',
      read: false
    },
    {
      id: 'alert_2',
      type: 'info',
      message: 'System maintenance scheduled for tonight',
      timestamp: '2024-01-15T10:45:00Z',
      read: false
    },
    {
      id: 'alert_3',
      type: 'error',
      message: 'Import session failed due to database connection timeout',
      timestamp: '2024-01-15T10:30:00Z',
      read: true
    }
  ];

  // Initialize with mock data
  useEffect(() => {
    setActiveSessions(mockActiveSessions);
    setSystemAlerts(mockSystemAlerts);
  }, []);

  // Auto-refresh functionality
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      // Simulate progress updates for active sessions
      setActiveSessions(prev => 
        prev.map(session => ({
          ...session,
          progress: Math.min(100, session.progress + Math.random() * 10)
        }))
      );
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval]);

  // Handle session control
  const handleSessionControl = useCallback((sessionId: string, action: 'pause' | 'resume' | 'stop') => {
    Modal.confirm({
      title: `${action.charAt(0).toUpperCase() + action.slice(1)} Session`,
      content: `Are you sure you want to ${action} this import session?`,
      onOk: () => {
        message.success(`Session ${action}d successfully`);
        // Update session status based on action
        setActiveSessions(prev => 
          prev.map(session => 
            session.id === sessionId 
              ? { ...session, status: action === 'stop' ? 'stopped' : action === 'pause' ? 'paused' : 'importing' }
              : session
          )
        );
      }
    });
  }, []);

  // Mark alert as read
  const markAlertAsRead = useCallback((alertId: string) => {
    setSystemAlerts(prev => 
      prev.map(alert => 
        alert.id === alertId ? { ...alert, read: true } : alert
      )
    );
  }, []);

  // Get unread alerts count
  const unreadAlertsCount = systemAlerts.filter(alert => !alert.read).length;

  // Calculate system statistics
  const systemStats = {
    totalActiveSessions: activeSessions.length,
    avgProgress: activeSessions.length > 0 
      ? activeSessions.reduce((sum, s) => sum + s.progress, 0) / activeSessions.length 
      : 0,
    systemHealth: 95, // Mock system health percentage
    queueLength: 3 // Mock queue length
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* Sidebar */}
      <Sider width={300} theme="light" style={{ borderRight: '1px solid #f0f0f0' }}>
        <div style={{ padding: '16px' }}>
          <Title level={4}>System Status</Title>
          
          {/* System Health */}
          <Card size="small" style={{ marginBottom: '16px' }}>
            <Statistic
              title="System Health"
              value={systemStats.systemHealth}
              suffix="%"
              valueStyle={{ 
                color: systemStats.systemHealth > 90 ? '#3f8600' : 
                       systemStats.systemHealth > 70 ? '#faad14' : '#cf1322' 
              }}
            />
          </Card>

          {/* Active Sessions */}
          <Card size="small" title="Active Sessions" style={{ marginBottom: '16px' }}>
            {activeSessions.length > 0 ? (
              <List
                size="small"
                dataSource={activeSessions}
                renderItem={(session) => (
                  <List.Item>
                    <div style={{ width: '100%' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text strong style={{ fontSize: '12px' }}>{session.fileName}</Text>
                        <Space size="small">
                          <Tooltip title="Pause">
                            <Button
                              type="text"
                              size="small"
                              icon={<PauseCircleOutlined />}
                              onClick={() => handleSessionControl(session.id, 'pause')}
                            />
                          </Tooltip>
                          <Tooltip title="Stop">
                            <Button
                              type="text"
                              size="small"
                              icon={<StopOutlined />}
                              onClick={() => handleSessionControl(session.id, 'stop')}
                              danger
                            />
                          </Tooltip>
                        </Space>
                      </div>
                      <div style={{ marginTop: '4px' }}>
                        <Tag size="small" color="processing">{session.status}</Tag>
                      </div>
                      <div style={{ marginTop: '4px' }}>
                        <div style={{ fontSize: '10px', color: '#999' }}>
                          {Math.round(session.progress)}% complete
                        </div>
                        <div style={{ width: '100%', height: '4px', backgroundColor: '#f0f0f0', borderRadius: '2px', marginTop: '2px' }}>
                          <div 
                            style={{ 
                              width: `${session.progress}%`, 
                              height: '100%', 
                              backgroundColor: '#1890ff', 
                              borderRadius: '2px',
                              transition: 'width 0.3s ease'
                            }} 
                          />
                        </div>
                      </div>
                    </div>
                  </List.Item>
                )}
              />
            ) : (
              <Text type="secondary" style={{ fontSize: '12px' }}>No active sessions</Text>
            )}
          </Card>

          {/* System Alerts */}
          <Card 
            size="small" 
            title={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>System Alerts</span>
                <Badge count={unreadAlertsCount} size="small" />
              </div>
            }
          >
            {systemAlerts.slice(0, 5).map((alert) => (
              <div 
                key={alert.id} 
                style={{ 
                  padding: '8px', 
                  marginBottom: '4px', 
                  backgroundColor: alert.read ? '#fafafa' : '#fff7e6',
                  borderRadius: '4px',
                  border: `1px solid ${alert.read ? '#f0f0f0' : '#ffd591'}`,
                  cursor: 'pointer'
                }}
                onClick={() => markAlertAsRead(alert.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <Badge 
                    status={alert.type === 'error' ? 'error' : alert.type === 'warning' ? 'warning' : 'processing'} 
                  />
                  <Text style={{ fontSize: '11px', marginLeft: '4px' }}>{alert.message}</Text>
                </div>
                <Text type="secondary" style={{ fontSize: '10px' }}>
                  {new Date(alert.timestamp).toLocaleTimeString()}
                </Text>
              </div>
            ))}
            
            {systemAlerts.length > 5 && (
              <Button 
                type="link" 
                size="small" 
                onClick={() => setNotificationsVisible(true)}
                style={{ padding: '0', fontSize: '11px' }}
              >
                View all alerts ({systemAlerts.length})
              </Button>
            )}
          </Card>
        </div>
      </Sider>

      {/* Main Content */}
      <Layout>
        <Content style={{ padding: '24px' }}>
          {/* Header */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Title level={2}>
                  <DashboardOutlined style={{ marginRight: '12px', color: '#1890ff' }} />
                  Import Monitoring
                </Title>
                <Paragraph type="secondary">
                  Monitor and manage your data import operations in real-time.
                </Paragraph>
              </div>
              
              <Space>
                <Tooltip title="Notifications">
                  <Button
                    icon={<BellOutlined />}
                    onClick={() => setNotificationsVisible(true)}
                  >
                    <Badge count={unreadAlertsCount} size="small" />
                  </Button>
                </Tooltip>
                
                <Button
                  icon={<SettingOutlined />}
                  onClick={() => setSettingsModalVisible(true)}
                >
                  Settings
                </Button>
                
                <Button
                  type="primary"
                  icon={<ExportOutlined />}
                  onClick={() => message.info('Export functionality coming soon')}
                >
                  Export Report
                </Button>
              </Space>
            </div>
          </div>

          {/* Quick Stats */}
          <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="Active Sessions"
                  value={systemStats.totalActiveSessions}
                  prefix={<PlayCircleOutlined />}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="Avg Progress"
                  value={systemStats.avgProgress}
                  precision={1}
                  suffix="%"
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="Queue Length"
                  value={systemStats.queueLength}
                  valueStyle={{ color: '#faad14' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card>
                <Statistic
                  title="System Health"
                  value={systemStats.systemHealth}
                  suffix="%"
                  valueStyle={{ 
                    color: systemStats.systemHealth > 90 ? '#3f8600' : 
                           systemStats.systemHealth > 70 ? '#faad14' : '#cf1322' 
                  }}
                />
              </Card>
            </Col>
          </Row>

          {/* Auto-refresh indicator */}
          {autoRefresh && (
            <Alert
              type="info"
              message={`Auto-refresh enabled (${refreshInterval / 1000}s interval)`}
              style={{ marginBottom: '16px' }}
              closable
              onClose={() => setAutoRefresh(false)}
            />
          )}

          {/* Main Tabs */}
          <Tabs activeKey={activeTab} onChange={setActiveTab}>
            <TabPane tab="Dashboard" key="dashboard">
              <ImportDashboard 
                refreshInterval={refreshInterval}
                showRealTimeUpdates={autoRefresh}
              />
            </TabPane>
            
            <TabPane tab="Live Sessions" key="live">
              <div>
                {activeSessions.length > 0 ? (
                  <Row gutter={[16, 16]}>
                    {activeSessions.map((session) => (
                      <Col xs={24} lg={12} key={session.id}>
                        <ProgressTracker
                          sessionId={session.id}
                          authToken={localStorage.getItem('authToken') || ''}
                          onComplete={(success) => {
                            message.success(`Session ${session.fileName} completed ${success ? 'successfully' : 'with errors'}`);
                            // Remove from active sessions
                            setActiveSessions(prev => prev.filter(s => s.id !== session.id));
                          }}
                          onError={(error) => message.error(error)}
                        />
                      </Col>
                    ))}
                  </Row>
                ) : (
                  <Card>
                    <div style={{ textAlign: 'center', padding: '40px' }}>
                      <PlayCircleOutlined style={{ fontSize: '48px', color: '#d9d9d9', marginBottom: '16px' }} />
                      <Title level={4} type="secondary">No Active Sessions</Title>
                      <Paragraph type="secondary">
                        All import sessions have completed. Start a new import to see live progress here.
                      </Paragraph>
                    </div>
                  </Card>
                )}
              </div>
            </TabPane>
            
            <TabPane tab="Analytics" key="analytics">
              <Card>
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <InfoCircleOutlined style={{ fontSize: '48px', color: '#d9d9d9', marginBottom: '16px' }} />
                  <Title level={4} type="secondary">Analytics Coming Soon</Title>
                  <Paragraph type="secondary">
                    Advanced analytics and reporting features will be available in the next release.
                  </Paragraph>
                </div>
              </Card>
            </TabPane>
          </Tabs>

          {/* Settings Modal */}
          <Modal
            title="Monitoring Settings"
            open={settingsModalVisible}
            onCancel={() => setSettingsModalVisible(false)}
            onOk={() => {
              message.success('Settings saved');
              setSettingsModalVisible(false);
            }}
          >
            <div>
              <div style={{ marginBottom: '16px' }}>
                <Text strong>Auto-refresh Settings</Text>
                <div style={{ marginTop: '8px' }}>
                  <Space>
                    <Text>Enable auto-refresh:</Text>
                    <Button
                      size="small"
                      type={autoRefresh ? 'primary' : 'default'}
                      onClick={() => setAutoRefresh(!autoRefresh)}
                    >
                      {autoRefresh ? 'ON' : 'OFF'}
                    </Button>
                  </Space>
                </div>
                {autoRefresh && (
                  <div style={{ marginTop: '8px' }}>
                    <Text>Refresh interval: </Text>
                    <Space>
                      <Button 
                        size="small" 
                        type={refreshInterval === 3000 ? 'primary' : 'default'}
                        onClick={() => setRefreshInterval(3000)}
                      >
                        3s
                      </Button>
                      <Button 
                        size="small" 
                        type={refreshInterval === 5000 ? 'primary' : 'default'}
                        onClick={() => setRefreshInterval(5000)}
                      >
                        5s
                      </Button>
                      <Button 
                        size="small" 
                        type={refreshInterval === 10000 ? 'primary' : 'default'}
                        onClick={() => setRefreshInterval(10000)}
                      >
                        10s
                      </Button>
                    </Space>
                  </div>
                )}
              </div>
            </div>
          </Modal>

          {/* Notifications Modal */}
          <Modal
            title="System Alerts"
            open={notificationsVisible}
            onCancel={() => setNotificationsVisible(false)}
            footer={[
              <Button key="clear" onClick={() => {
                setSystemAlerts(prev => prev.map(alert => ({ ...alert, read: true })));
                message.success('All alerts marked as read');
              }}>
                Mark All as Read
              </Button>,
              <Button key="close" type="primary" onClick={() => setNotificationsVisible(false)}>
                Close
              </Button>
            ]}
            width={600}
          >
            <List
              dataSource={systemAlerts}
              renderItem={(alert) => (
                <List.Item
                  style={{ 
                    backgroundColor: alert.read ? '#fafafa' : '#fff7e6',
                    padding: '12px',
                    marginBottom: '8px',
                    borderRadius: '4px'
                  }}
                >
                  <List.Item.Meta
                    avatar={
                      <Badge 
                        status={alert.type === 'error' ? 'error' : alert.type === 'warning' ? 'warning' : 'processing'} 
                      />
                    }
                    title={alert.message}
                    description={new Date(alert.timestamp).toLocaleString()}
                  />
                  {!alert.read && (
                    <Button 
                      size="small" 
                      onClick={() => markAlertAsRead(alert.id)}
                    >
                      Mark as Read
                    </Button>
                  )}
                </List.Item>
              )}
            />
          </Modal>
        </Content>
      </Layout>
    </Layout>
  );
};

export default ImportMonitoringPage;