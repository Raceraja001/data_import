import React from 'react';
import { Card, Typography, Steps, Button, Space } from 'antd';
import { 
  UploadOutlined, 
  SettingOutlined, 
  PlayCircleOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';

const { Title, Paragraph } = Typography;

const ETLPage: React.FC = () => {
  const [currentStep, setCurrentStep] = React.useState(0);

  const steps = [
    {
      title: 'Upload File',
      description: 'Upload your Excel file',
      icon: <UploadOutlined />,
    },
    {
      title: 'Map Columns',
      description: 'Map Excel columns to database fields',
      icon: <SettingOutlined />,
    },
    {
      title: 'Import Data',
      description: 'Start the data import process',
      icon: <PlayCircleOutlined />,
    },
    {
      title: 'Complete',
      description: 'Import completed successfully',
      icon: <CheckCircleOutlined />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Title level={2} className="!mb-2">
          Data Import (ETL)
        </Title>
        <Paragraph type="secondary">
          Import your Excel data into the system with our step-by-step process.
        </Paragraph>
      </div>

      {/* Progress Steps */}
      <Card>
        <Steps
          current={currentStep}
          items={steps}
          className="mb-6"
        />
      </Card>

      {/* Main Content */}
      <Card>
        <div className="text-center py-12">
          <div className="text-6xl text-gray-300 mb-6">
            <UploadOutlined />
          </div>
          <Title level={3} className="!mb-4">
            Ready to Import Data
          </Title>
          <Paragraph type="secondary" className="text-lg mb-8">
            This ETL interface will be implemented in the next tasks. It will include:
          </Paragraph>
          
          <div className="max-w-2xl mx-auto text-left space-y-4 mb-8">
            <div className="flex items-start space-x-3">
              <UploadOutlined className="text-primary-500 mt-1" />
              <div>
                <div className="font-medium">File Upload</div>
                <div className="text-gray-600">Drag and drop Excel files with validation</div>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <SettingOutlined className="text-primary-500 mt-1" />
              <div>
                <div className="font-medium">Column Mapping</div>
                <div className="text-gray-600">Interactive mapping of Excel columns to database fields</div>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <PlayCircleOutlined className="text-primary-500 mt-1" />
              <div>
                <div className="font-medium">Real-time Import</div>
                <div className="text-gray-600">Live progress tracking with WebSocket updates</div>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircleOutlined className="text-primary-500 mt-1" />
              <div>
                <div className="font-medium">Error Handling</div>
                <div className="text-gray-600">Comprehensive error reporting and recovery options</div>
              </div>
            </div>
          </div>

          <Space>
            <Button type="primary" size="large" disabled>
              Start Import Process
            </Button>
            <Button size="large" disabled>
              View Import History
            </Button>
          </Space>
        </div>
      </Card>
    </div>
  );
};

export default ETLPage;