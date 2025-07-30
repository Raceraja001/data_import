import React from 'react';
import { Card, Typography, Button } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';

const { Title, Text } = Typography;

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuthStore();

  // Mock login for development
  const handleMockLogin = () => {
    const mockUser = {
      id: 'user-123',
      email: 'admin@localhost',
      firstName: 'Admin',
      lastName: 'User',
      organizationId: 'org-123',
      roles: ['admin'],
      permissions: ['etl:read', 'etl:write', 'reports:read', 'settings:read'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const mockOrganization = {
      id: 'org-123',
      name: 'Default Organization',
      slug: 'default',
      settings: {},
      subscriptionPlan: 'professional' as const,
      subscriptionStatus: 'active' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    login(mockUser, mockOrganization, 'mock-jwt-token', 'mock-refresh-token');
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <UserOutlined className="text-2xl text-white" />
          </div>
          <Title level={2} className="!mb-2">
            Welcome Back
          </Title>
          <Text type="secondary">
            Sign in to Dynamic Reporting System
          </Text>
        </div>

        <div className="space-y-4">
          <Button
            type="primary"
            size="large"
            block
            onClick={handleMockLogin}
            className="h-12"
          >
            Mock Login (Development)
          </Button>
          
          <div className="text-center">
            <Text type="secondary" className="text-sm">
              This is a development login. In production, this would be replaced with proper authentication.
            </Text>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default LoginPage;