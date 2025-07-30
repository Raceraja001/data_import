import React from 'react';
import { Card, Row, Col, Statistic, Typography, Button, Space } from 'antd';
import { 
  DatabaseOutlined, 
  FileTextOutlined, 
  CheckCircleOutlined,
  ClockCircleOutlined,
  PlusOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Title, Paragraph } = Typography;

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <Title level={2} className="!mb-2">
          Dashboard
        </Title>
        <Paragraph type="secondary">
          Welcome to the Dynamic Reporting System. Get started by importing your data or creating reports.
        </Paragraph>
      </div>

      {/* Quick Stats */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Imports"
              value={0}
              prefix={<DatabaseOutlined />}
              valueStyle={{ color: '#0ea5e9' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Active Sessions"
              value={0}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#f59e0b' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Completed"
              value={0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#22c55e' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Reports Created"
              value={0}
              prefix={<FileTextOutlined />}
              valueStyle={{ color: '#8b5cf6' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Quick Actions */}
      <Card title="Quick Actions">
        <Space size="large" wrap>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            size="large"
            onClick={() => navigate('/etl')}
          >
            Import Data
          </Button>
          <Button
            icon={<BarChartOutlined />}
            size="large"
            onClick={() => navigate('/reports')}
          >
            Create Report
          </Button>
        </Space>
      </Card>

      {/* Recent Activity */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Recent Imports" extra={<Button type="link">View All</Button>}>
            <div className="text-center py-8">
              <DatabaseOutlined className="text-4xl text-gray-300 mb-4" />
              <Paragraph type="secondary">
                No recent imports. Start by uploading your first Excel file.
              </Paragraph>
              <Button type="primary" onClick={() => navigate('/etl')}>
                Import Data
              </Button>
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Recent Reports" extra={<Button type="link">View All</Button>}>
            <div className="text-center py-8">
              <BarChartOutlined className="text-4xl text-gray-300 mb-4" />
              <Paragraph type="secondary">
                No reports created yet. Create your first report from imported data.
              </Paragraph>
              <Button onClick={() => navigate('/reports')}>
                Create Report
              </Button>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;