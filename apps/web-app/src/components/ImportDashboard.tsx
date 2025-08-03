/**
 * Import Monitoring Dashboard
 * 
 * Comprehensive dashboard for monitoring import sessions with real-time updates,
 * error log viewing, statistics, and session management capabilities.
 */

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  Card,
  Table,
  Space,
  Button,
  Tag,
  Progress,
  Typography,
  Row,
  Col,
  Statistic,
  Alert,
  Input,
  Select,
  DatePicker,
  Modal,
  List,
  Tabs,
  Tooltip,
  Badge,
  Drawer,
  Timeline,
  Empty,
  Spin,
  message
} from 'antd';
import {
  ReloadOutlined,
  EyeOutlined,
  DownloadOutlined,
  DeleteOutlined,
  SearchOutlined,
  FilterOutlined,
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  StopOutlined,
  FileExcelOutlined,
  BarChartOutlined,
  LineChartOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { Line, Bar, Pie } from '@ant-design/plots';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Search } = Input;
const { Option } = Select;
const { RangePicker } = DatePicker;
const { TabPane } = Tabs;

interface ImportSession {
  id: string;
  fileName: string;
  status: 'created' | 'uploading' | 'uploaded' | 'analyzing' | 'mapping' | 'transforming' | 'validating' | 'importing' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  totalRows: number;
  processedRows: number;
  validRows: number;
  invalidRows: number;
  errorCount: number;
  warningCount: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  duration?: number;
  fileSize: number;
  userId: string;
  userName: string;
}

interface ErrorLog {
  id: string;
  sessionId: string;
  timestamp: string;
  type: 'error' | 'warning' | 'info';
  message: string;
  rowIndex?: number;
  columnName?: string;
  details?: string;
}

interface ImportDashboardProps {
  refreshInterval?: number;
  showRealTimeUpdates?: boolean;
  onSessionSelect?: (session: ImportSession) => void;
}

const ImportDashboard: React.FC<ImportDashboardProps> = ({
  refreshInterval = 5000,
  showRealTimeUpdates = true,
  onSessionSelect
}) => {
  const [sessions, setSessions] = useState<ImportSession[]>([]);
  const [errorLogs, setErrorLogs] = useState<ErrorLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedSession, setSelectedSession] = useState<ImportSession | null>(null);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [errorDrawerVisible, setErrorDrawerVisible] = useState(false);
  const [exportModalVisible, setExportModalVisible] = useState(false);
  
  // Filters
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
  const [userFilter, setUserFilter] = useState<string>('all');

  // Mock data for demonstration
  const mockSessions: ImportSession[] = [
    {
      id: 'session_1',
      fileName: 'employees_2024.xlsx',
      status: 'completed',
      progress: 100,
      totalRows: 5000,
      processedRows: 5000,
      validRows: 4850,
      invalidRows: 150,
      errorCount: 150,
      warningCount: 25,
      createdAt: '2024-01-15T10:30:00Z',
      updatedAt: '2024-01-15T10:45:00Z',
      completedAt: '2024-01-15T10:45:00Z',
      duration: 900,
      fileSize: 2048000,
      userId: 'user_1',
      userName: 'John Doe'
    },
    {
      id: 'session_2',
      fileName: 'customers_q4.xlsx',
      status: 'importing',
      progress: 65,
      totalRows: 12000,
      processedRows: 7800,
      validRows: 7650,
      invalidRows: 150,
      errorCount: 150,
      warningCount: 45,
      createdAt: '2024-01-15T11:00:00Z',
      updatedAt: '2024-01-15T11:15:00Z',
      duration: 900,
      fileSize: 5120000,
      userId: 'user_2',
      userName: 'Jane Smith'
    },
    {
      id: 'session_3',
      fileName: 'products_catalog.xlsx',
      status: 'failed',
      progress: 25,
      totalRows: 8000,
      processedRows: 2000,
      validRows: 1800,
      invalidRows: 200,
      errorCount: 200,
      warningCount: 10,
      createdAt: '2024-01-15T09:15:00Z',
      updatedAt: '2024-01-15T09:30:00Z',
      completedAt: '2024-01-15T09:30:00Z',
      duration: 900,
      fileSize: 3072000,
      userId: 'user_1',
      userName: 'John Doe'
    }
  ];

  const mockErrorLogs: ErrorLog[] = [
    {
      id: 'error_1',
      sessionId: 'session_1',
      timestamp: '2024-01-15T10:35:00Z',
      type: 'error',
      message: 'Invalid email format',
      rowIndex: 150,
      columnName: 'email',
      details: 'Value "invalid-email" does not match email pattern'
    },
    {
      id: 'error_2',
      sessionId: 'session_1',
      timestamp: '2024-01-15T10:36:00Z',
      type: 'warning',
      message: 'Missing phone number',
      rowIndex: 200,
      columnName: 'phone',
      details: 'Phone field is empty but not required'
    },
    {
      id: 'error_3',
      sessionId: 'session_2',
      timestamp: '2024-01-15T11:10:00Z',
      type: 'error',
      message: 'Date parsing failed',
      rowIndex: 1500,
      columnName: 'birth_date',
      details: 'Unable to parse date "32/13/2023"'
    }
  ];

  // Initialize with mock data
  useEffect(() => {
    setSessions(mockSessions);
    setErrorLogs(mockErrorLogs);
  }, []);

  // Load sessions from API
  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      setSessions(mockSessions);
    } catch (error) {
      message.error('Failed to load import sessions');
    } finally {
      setLoading(false);
    }
  }, []);

  // Load error logs for a session
  const loadErrorLogs = useCallback(async (sessionId: string) => {
    try {
      // Simulate API call
      const sessionErrors = mockErrorLogs.filter(log => log.sessionId === sessionId);
      setErrorLogs(sessionErrors);
    } catch (error) {
      message.error('Failed to load error logs');
    }
  }, []);

  // Filter sessions based on search and filters
  const filteredSessions = useMemo(() => {
    return sessions.filter(session => {
      // Search filter
      if (searchText && !session.fileName.toLowerCase().includes(searchText.toLowerCase()) &&
          !session.userName.toLowerCase().includes(searchText.toLowerCase())) {
        return false;
      }

      // Status filter
      if (statusFilter !== 'all' && session.status !== statusFilter) {
        return false;
      }

      // Date range filter
      if (dateRange) {
        const sessionDate = dayjs(session.createdAt);
        if (!sessionDate.isBetween(dateRange[0], dateRange[1], 'day', '[]')) {
          return false;
        }
      }

      // User filter
      if (userFilter !== 'all' && session.userId !== userFilter) {
        return false;
      }

      return true;
    });
  }, [sessions, searchText, statusFilter, dateRange, userFilter]);

  // Calculate dashboard statistics
  const dashboardStats = useMemo(() => {
    const totalSessions = sessions.length;
    const activeSessions = sessions.filter(s => ['uploading', 'analyzing', 'mapping', 'transforming', 'validating', 'importing'].includes(s.status)).length;
    const completedSessions = sessions.filter(s => s.status === 'completed').length;
    const failedSessions = sessions.filter(s => s.status === 'failed').length;
    
    const totalRows = sessions.reduce((sum, s) => sum + s.totalRows, 0);
    const processedRows = sessions.reduce((sum, s) => sum + s.processedRows, 0);
    const totalErrors = sessions.reduce((sum, s) => sum + s.errorCount, 0);
    
    const successRate = totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0;
    const avgDuration = sessions.filter(s => s.duration).reduce((sum, s) => sum + (s.duration || 0), 0) / sessions.filter(s => s.duration).length || 0;

    return {
      totalSessions,
      activeSessions,
      completedSessions,
      failedSessions,
      totalRows,
      processedRows,
      totalErrors,
      successRate,
      avgDuration
    };
  }, [sessions]);

  // Get status color
  const getStatusColor = useCallback((status: string) => {
    switch (status) {
      case 'completed': return 'success';
      case 'failed': return 'error';
      case 'cancelled': return 'default';
      case 'importing': case 'transforming': case 'validating': return 'processing';
      default: return 'warning';
    }
  }, []);

  // Get status icon
  const getStatusIcon = useCallback((status: string) => {
    switch (status) {
      case 'completed': return <CheckCircleOutlined />;
      case 'failed': return <ExclamationCircleOutlined />;
      case 'importing': case 'transforming': case 'validating': return <PlayCircleOutlined />;
      default: return <ClockCircleOutlined />;
    }
  }, []);

  // Format file size
  const formatFileSize = useCallback((bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }, []);

  // Format duration
  const formatDuration = useCallback((seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  }, []);

  // Handle session details
  const handleViewDetails = useCallback((session: ImportSession) => {
    setSelectedSession(session);
    setDetailsModalVisible(true);
    loadErrorLogs(session.id);
  }, [loadErrorLogs]);

  // Handle error log viewing
  const handleViewErrors = useCallback((session: ImportSession) => {
    setSelectedSession(session);
    loadErrorLogs(session.id);
    setErrorDrawerVisible(true);
  }, [loadErrorLogs]);

  // Export session data
  const handleExportSession = useCallback((session: ImportSession) => {
    setSelectedSession(session);
    setExportModalVisible(true);
  }, []);

  // Delete session
  const handleDeleteSession = useCallback((sessionId: string) => {
    Modal.confirm({
      title: 'Delete Import Session',
      content: 'Are you sure you want to delete this import session? This action cannot be undone.',
      okText: 'Delete',
      okType: 'danger',
      onOk: () => {
        setSessions(prev => prev.filter(s => s.id !== sessionId));
        message.success('Import session deleted');
      }
    });
  }, []);

  // Table columns
  const columns: ColumnsType<ImportSession> = [
    {
      title: 'File Name',
      dataIndex: 'fileName',
      key: 'fileName',
      render: (fileName: string, record: ImportSession) => (
        <div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <FileExcelOutlined style={{ marginRight: '8px', color: '#52c41a' }} />
            <Text strong>{fileName}</Text>
          </div>
          <Text type="secondary" style={{ fontSize: '12px' }}>
            {formatFileSize(record.fileSize)} • {record.userName}
          </Text>
        </div>
      ),
      sorter: (a, b) => a.fileName.localeCompare(b.fileName)
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusColor(status)} icon={getStatusIcon(status)}>
          {status.toUpperCase()}
        </Tag>
      ),
      filters: [
        { text: 'Completed', value: 'completed' },
        { text: 'Failed', value: 'failed' },
        { text: 'Importing', value: 'importing' },
        { text: 'Processing', value: 'transforming' }
      ],
      onFilter: (value, record) => record.status === value
    },
    {
      title: 'Progress',
      dataIndex: 'progress',
      key: 'progress',
      render: (progress: number, record: ImportSession) => (
        <div>
          <Progress 
            percent={progress} 
            size="small" 
            status={record.status === 'failed' ? 'exception' : 'active'}
          />
          <Text type="secondary" style={{ fontSize: '12px' }}>
            {record.processedRows.toLocaleString()} / {record.totalRows.toLocaleString()} rows
          </Text>
        </div>
      ),
      sorter: (a, b) => a.progress - b.progress
    },
    {
      title: 'Results',
      key: 'results',
      render: (_, record: ImportSession) => (
        <div>
          <div>
            <Badge status="success" />
            <Text style={{ fontSize: '12px' }}>{record.validRows.toLocaleString()} valid</Text>
          </div>
          <div>
            <Badge status="error" />
            <Text style={{ fontSize: '12px' }}>{record.invalidRows.toLocaleString()} invalid</Text>
          </div>
        </div>
      )
    },
    {
      title: 'Errors',
      dataIndex: 'errorCount',
      key: 'errorCount',
      render: (errorCount: number, record: ImportSession) => (
        <div>
          <Tag color={errorCount > 0 ? 'red' : 'green'}>
            {errorCount} errors
          </Tag>
          {record.warningCount > 0 && (
            <Tag color="orange" style={{ marginTop: '2px' }}>
              {record.warningCount} warnings
            </Tag>
          )}
        </div>
      ),
      sorter: (a, b) => a.errorCount - b.errorCount
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (createdAt: string, record: ImportSession) => (
        <div>
          <Text>{dayjs(createdAt).format('MMM DD, YYYY')}</Text>
          <br />
          <Text type="secondary" style={{ fontSize: '12px' }}>
            {dayjs(createdAt).format('HH:mm:ss')}
          </Text>
          {record.duration && (
            <div>
              <Text type="secondary" style={{ fontSize: '12px' }}>
                {formatDuration(record.duration)}
              </Text>
            </div>
          )}
        </div>
      ),
      sorter: (a, b) => dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix()
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record: ImportSession) => (
        <Space size="small">
          <Tooltip title="View Details">
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handleViewDetails(record)}
            />
          </Tooltip>
          
          {record.errorCount > 0 && (
            <Tooltip title="View Errors">
              <Button
                type="text"
                size="small"
                icon={<ExclamationCircleOutlined />}
                onClick={() => handleViewErrors(record)}
                danger
              />
            </Tooltip>
          )}
          
          <Tooltip title="Export Report">
            <Button
              type="text"
              size="small"
              icon={<DownloadOutlined />}
              onClick={() => handleExportSession(record)}
            />
          </Tooltip>
          
          <Tooltip title="Delete Session">
            <Button
              type="text"
              size="small"
              icon={<DeleteOutlined />}
              onClick={() => handleDeleteSession(record.id)}
              danger
            />
          </Tooltip>
        </Space>
      )
    }
  ];

  // Chart data for analytics
  const chartData = useMemo(() => {
    const statusData = [
      { status: 'Completed', count: dashboardStats.completedSessions, type: 'success' },
      { status: 'Failed', count: dashboardStats.failedSessions, type: 'error' },
      { status: 'Active', count: dashboardStats.activeSessions, type: 'processing' }
    ];

    const timelineData = sessions.map(session => ({
      date: dayjs(session.createdAt).format('MMM DD'),
      value: session.processedRows,
      category: session.status
    }));

    return { statusData, timelineData };
  }, [sessions, dashboardStats]);

  return (
    <div style={{ padding: '24px' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={2}>
            <BarChartOutlined style={{ marginRight: '12px', color: '#1890ff' }} />
            Import Dashboard
          </Title>
          <Space>
            <Button
              icon={<ReloadOutlined />}
              onClick={loadSessions}
              loading={loading}
            >
              Refresh
            </Button>
          </Space>
        </div>
      </div>

      {/* Statistics Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Total Sessions"
              value={dashboardStats.totalSessions}
              prefix={<FileExcelOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Active Sessions"
              value={dashboardStats.activeSessions}
              prefix={<PlayCircleOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Success Rate"
              value={dashboardStats.successRate}
              precision={1}
              suffix="%"
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Total Errors"
              value={dashboardStats.totalErrors}
              prefix={<ExclamationCircleOutlined />}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Charts */}
      <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
        <Col xs={24} md={12}>
          <Card title="Session Status Distribution" size="small">
            <Pie
              data={chartData.statusData}
              angleField="count"
              colorField="status"
              radius={0.8}
              height={200}
              legend={{
                position: 'bottom'
              }}
            />
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card title="Processing Timeline" size="small">
            <Line
              data={chartData.timelineData}
              xField="date"
              yField="value"
              seriesField="category"
              height={200}
              smooth={true}
            />
          </Card>
        </Col>
      </Row>

      {/* Filters */}
      <Card style={{ marginBottom: '16px' }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={6}>
            <Search
              placeholder="Search files or users..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
            />
          </Col>
          <Col xs={24} sm={12} md={4}>
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: '100%' }}
              placeholder="Filter by status"
            >
              <Option value="all">All Status</Option>
              <Option value="completed">Completed</Option>
              <Option value="failed">Failed</Option>
              <Option value="importing">Importing</Option>
              <Option value="transforming">Processing</Option>
            </Select>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <RangePicker
              value={dateRange}
              onChange={setDateRange}
              style={{ width: '100%' }}
              placeholder={['Start Date', 'End Date']}
            />
          </Col>
          <Col xs={24} sm={12} md={4}>
            <Select
              value={userFilter}
              onChange={setUserFilter}
              style={{ width: '100%' }}
              placeholder="Filter by user"
            >
              <Option value="all">All Users</Option>
              <Option value="user_1">John Doe</Option>
              <Option value="user_2">Jane Smith</Option>
            </Select>
          </Col>
          <Col xs={24} sm={12} md={4}>
            <Button
              icon={<FilterOutlined />}
              onClick={() => {
                setSearchText('');
                setStatusFilter('all');
                setDateRange(null);
                setUserFilter('all');
              }}
            >
              Clear Filters
            </Button>
          </Col>
        </Row>
      </Card>

      {/* Sessions Table */}
      <Card>
        <Table
          columns={columns}
          dataSource={filteredSessions}
          rowKey="id"
          loading={loading}
          pagination={{
            total: filteredSessions.length,
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} sessions`
          }}
          scroll={{ x: 1200 }}
        />
      </Card>

      {/* Session Details Modal */}
      <Modal
        title={`Session Details: ${selectedSession?.fileName}`}
        open={detailsModalVisible}
        onCancel={() => setDetailsModalVisible(false)}
        footer={null}
        width={800}
      >
        {selectedSession && (
          <Tabs defaultActiveKey="overview">
            <TabPane tab="Overview" key="overview">
              <Row gutter={[16, 16]}>
                <Col span={12}>
                  <Card size="small" title="Session Info">
                    <p><strong>ID:</strong> {selectedSession.id}</p>
                    <p><strong>File:</strong> {selectedSession.fileName}</p>
                    <p><strong>Size:</strong> {formatFileSize(selectedSession.fileSize)}</p>
                    <p><strong>User:</strong> {selectedSession.userName}</p>
                    <p><strong>Status:</strong> <Tag color={getStatusColor(selectedSession.status)}>{selectedSession.status}</Tag></p>
                  </Card>
                </Col>
                <Col span={12}>
                  <Card size="small" title="Processing Stats">
                    <p><strong>Total Rows:</strong> {selectedSession.totalRows.toLocaleString()}</p>
                    <p><strong>Processed:</strong> {selectedSession.processedRows.toLocaleString()}</p>
                    <p><strong>Valid:</strong> {selectedSession.validRows.toLocaleString()}</p>
                    <p><strong>Invalid:</strong> {selectedSession.invalidRows.toLocaleString()}</p>
                    <p><strong>Errors:</strong> {selectedSession.errorCount}</p>
                  </Card>
                </Col>
              </Row>
            </TabPane>
            <TabPane tab="Timeline" key="timeline">
              <Timeline>
                <Timeline.Item color="blue">
                  <p>Session Created</p>
                  <Text type="secondary">{dayjs(selectedSession.createdAt).format('YYYY-MM-DD HH:mm:ss')}</Text>
                </Timeline.Item>
                <Timeline.Item color="green">
                  <p>File Uploaded</p>
                  <Text type="secondary">{dayjs(selectedSession.createdAt).add(1, 'minute').format('YYYY-MM-DD HH:mm:ss')}</Text>
                </Timeline.Item>
                <Timeline.Item color="orange">
                  <p>Processing Started</p>
                  <Text type="secondary">{dayjs(selectedSession.createdAt).add(2, 'minute').format('YYYY-MM-DD HH:mm:ss')}</Text>
                </Timeline.Item>
                {selectedSession.completedAt && (
                  <Timeline.Item color={selectedSession.status === 'completed' ? 'green' : 'red'}>
                    <p>Processing {selectedSession.status === 'completed' ? 'Completed' : 'Failed'}</p>
                    <Text type="secondary">{dayjs(selectedSession.completedAt).format('YYYY-MM-DD HH:mm:ss')}</Text>
                  </Timeline.Item>
                )}
              </Timeline>
            </TabPane>
          </Tabs>
        )}
      </Modal>

      {/* Error Logs Drawer */}
      <Drawer
        title={`Error Logs: ${selectedSession?.fileName}`}
        placement="right"
        onClose={() => setErrorDrawerVisible(false)}
        open={errorDrawerVisible}
        width={600}
      >
        {errorLogs.length > 0 ? (
          <List
            dataSource={errorLogs}
            renderItem={(error) => (
              <List.Item>
                <List.Item.Meta
                  avatar={
                    <Badge 
                      status={error.type === 'error' ? 'error' : error.type === 'warning' ? 'warning' : 'processing'} 
                    />
                  }
                  title={
                    <div>
                      <Text strong>{error.message}</Text>
                      <Tag size="small" style={{ marginLeft: '8px' }}>
                        {error.type.toUpperCase()}
                      </Tag>
                    </div>
                  }
                  description={
                    <div>
                      <Text type="secondary" style={{ fontSize: '12px' }}>
                        {dayjs(error.timestamp).format('YYYY-MM-DD HH:mm:ss')}
                      </Text>
                      {error.rowIndex !== undefined && (
                        <div>
                          <Text type="secondary" style={{ fontSize: '12px' }}>
                            Row {error.rowIndex + 1}
                            {error.columnName && `, Column: ${error.columnName}`}
                          </Text>
                        </div>
                      )}
                      {error.details && (
                        <div style={{ marginTop: '4px' }}>
                          <Text style={{ fontSize: '12px' }}>{error.details}</Text>
                        </div>
                      )}
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        ) : (
          <Empty description="No errors found for this session" />
        )}
      </Drawer>

      {/* Export Modal */}
      <Modal
        title="Export Session Report"
        open={exportModalVisible}
        onCancel={() => setExportModalVisible(false)}
        onOk={() => {
          message.success('Report exported successfully');
          setExportModalVisible(false);
        }}
      >
        <p>Select the format for exporting the session report:</p>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Button block>Export as PDF</Button>
          <Button block>Export as Excel</Button>
          <Button block>Export as CSV</Button>
        </Space>
      </Modal>
    </div>
  );
};

export default ImportDashboard;