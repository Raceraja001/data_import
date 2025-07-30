import React from 'react';
import { Result, Button, Typography, Card } from 'antd';
import { ReloadOutlined, HomeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Paragraph, Text } = Typography;

interface ErrorFallbackProps {
  error: Error;
  resetErrorBoundary: () => void;
}

const ErrorFallback: React.FC<ErrorFallbackProps> = ({ 
  error, 
  resetErrorBoundary 
}) => {
  const navigate = useNavigate();

  const handleGoHome = () => {
    navigate('/');
    resetErrorBoundary();
  };

  const handleReload = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="max-w-2xl w-full">
        <Result
          status="error"
          title="Something went wrong"
          subTitle="An unexpected error occurred. Please try refreshing the page or contact support if the problem persists."
          extra={[
            <Button 
              type="primary" 
              icon={<ReloadOutlined />}
              onClick={resetErrorBoundary}
              key="retry"
            >
              Try Again
            </Button>,
            <Button 
              icon={<HomeOutlined />}
              onClick={handleGoHome}
              key="home"
            >
              Go Home
            </Button>,
            <Button 
              onClick={handleReload}
              key="reload"
            >
              Reload Page
            </Button>,
          ]}
        >
          <div className="text-left">
            <Paragraph>
              <Text strong>Error Details:</Text>
            </Paragraph>
            <Paragraph>
              <Text code className="text-red-600">
                {error.message}
              </Text>
            </Paragraph>
            
            {import.meta.env.DEV && (
              <details className="mt-4">
                <summary className="cursor-pointer text-gray-600 hover:text-gray-800">
                  <Text type="secondary">Show technical details</Text>
                </summary>
                <pre className="mt-2 p-4 bg-gray-100 rounded text-xs overflow-auto max-h-64">
                  {error.stack}
                </pre>
              </details>
            )}
          </div>
        </Result>
      </Card>
    </div>
  );
};

export default ErrorFallback;