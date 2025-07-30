import React, { useState } from 'react';
import { Layout, Menu, Avatar, Dropdown, Typography, Button, Space } from 'antd';
import { 
  MenuFoldOutlined, 
  MenuUnfoldOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  BarChartOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
  BellOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import type { NavigationItem } from '@/types';

const { Header, Sider, Content } = Layout;
const { Title, Text } = Typography;

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, organization, logout } = useAuthStore();

  // Navigation items
  const navigationItems: NavigationItem[] = [
    {
      key: 'dashboard',
      label: 'Dashboard',
      icon: <DashboardOutlined />,
      path: '/dashboard',
    },
    {
      key: 'etl',
      label: 'Data Import',
      icon: <DatabaseOutlined />,
      path: '/etl',
      permissions: ['etl:read'],
    },
    {
      key: 'reports',
      label: 'Reports',
      icon: <BarChartOutlined />,
      path: '/reports',
      permissions: ['reports:read'],
    },
    {
      key: 'settings',
      label: 'Settings',
      icon: <SettingOutlined />,
      path: '/settings',
      permissions: ['settings:read'],
    },
  ];

  // Filter navigation items based on user permissions
  const filteredNavItems = navigationItems.filter(item => {
    if (!item.permissions || item.permissions.length === 0) return true;
    if (!user?.permissions) return false;
    return item.permissions.some(permission => user.permissions.includes(permission));
  });

  // Convert navigation items to Ant Design menu items
  const menuItems = filteredNavItems.map(item => ({
    key: item.key,
    icon: item.icon,
    label: item.label,
    onClick: () => navigate(item.path),
  }));

  // Get current selected menu key
  const selectedKey = filteredNavItems.find(item => 
    location.pathname.startsWith(item.path)
  )?.key || 'dashboard';

  // User dropdown menu
  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Profile',
      onClick: () => navigate('/profile'),
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: 'Settings',
      onClick: () => navigate('/settings'),
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Logout',
      onClick: () => {
        logout();
        navigate('/login');
      },
    },
  ];

  return (
    <Layout className="min-h-screen">
      {/* Sidebar */}
      <Sider 
        trigger={null} 
        collapsible 
        collapsed={collapsed}
        className="shadow-lg"
        width={256}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-center border-b border-gray-200">
          {collapsed ? (
            <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
              <Text className="text-white font-bold text-lg">D</Text>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
                <Text className="text-white font-bold text-lg">D</Text>
              </div>
              <Title level={4} className="!mb-0 !text-gray-800">
                DRS
              </Title>
            </div>
          )}
        </div>

        {/* Navigation Menu */}
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          className="border-r-0 mt-4"
        />

        {/* Organization Info */}
        {!collapsed && organization && (
          <div className="absolute bottom-4 left-4 right-4 p-3 bg-gray-50 rounded-lg">
            <Text type="secondary" className="text-xs">
              Organization
            </Text>
            <div className="truncate">
              <Text className="text-sm font-medium">
                {organization.name}
              </Text>
            </div>
          </div>
        )}
      </Sider>

      {/* Main Layout */}
      <Layout>
        {/* Header */}
        <Header className="flex items-center justify-between px-6 bg-white shadow-sm">
          <div className="flex items-center space-x-4">
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              className="text-lg"
            />
            
            <div>
              <Title level={4} className="!mb-0">
                {filteredNavItems.find(item => item.key === selectedKey)?.label || 'Dashboard'}
              </Title>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Notifications */}
            <Button
              type="text"
              icon={<BellOutlined />}
              className="text-lg"
            />

            {/* User Menu */}
            <Dropdown
              menu={{ items: userMenuItems }}
              placement="bottomRight"
              trigger={['click']}
            >
              <div className="flex items-center space-x-3 cursor-pointer hover:bg-gray-50 px-3 py-2 rounded-lg transition-colors">
                <Avatar 
                  src={user?.avatarUrl} 
                  icon={<UserOutlined />}
                  size="default"
                />
                <div className="hidden md:block">
                  <div className="text-sm font-medium text-gray-900">
                    {user?.firstName} {user?.lastName}
                  </div>
                  <div className="text-xs text-gray-500">
                    {user?.email}
                  </div>
                </div>
              </div>
            </Dropdown>
          </div>
        </Header>

        {/* Content */}
        <Content className="m-6 p-6 bg-white rounded-lg shadow-sm min-h-[calc(100vh-112px)]">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default AppLayout;