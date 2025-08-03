/**
 * Responsive Layout Component
 * 
 * Adaptive layout component that provides responsive behavior
 * and mobile-optimized navigation and content organization.
 */

import React, { useState, useCallback, ReactNode } from 'react';
import {
  Layout,
  Menu,
  Drawer,
  Button,
  Space,
  Typography,
  Avatar,
  Dropdown,
  Badge,
  Affix,
  BackTop
} from 'antd';
import {
  MenuOutlined,
  CloseOutlined,
  BellOutlined,
  UserOutlined,
  SettingOutlined,
  LogoutOutlined,
  UpOutlined,
  DashboardOutlined,
  UploadOutlined,
  TableOutlined,
  BarChartOutlined
} from '@ant-design/icons';
import { useResponsive } from '../hooks/useResponsive';

const { Header, Sider, Content, Footer } = Layout;
const { Title, Text } = Typography;

interface ResponsiveLayoutProps {
  children: ReactNode;
  title?: string;
  selectedKey?: string;
  onMenuSelect?: (key: string) => void;
  showNotifications?: boolean;
  notificationCount?: number;
  user?: {
    name: string;
    avatar?: string;
    email?: string;
  };
  onLogout?: () => void;
}

const ResponsiveLayout: React.FC<ResponsiveLayoutProps> = ({
  children,
  title = 'ETL Data Import Tool',
  selectedKey = 'dashboard',
  onMenuSelect,
  showNotifications = true,
  notificationCount = 0,
  user = { name: 'John Doe', email: 'john@example.com' },
  onLogout
}) => {
  const responsive = useResponsive();
  const [mobileMenuVisible, setMobileMenuVisible] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Menu items
  const menuItems = [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: 'Dashboard',
      path: '/dashboard'
    },
    {
      key: 'upload',
      icon: <UploadOutlined />,
      label: 'Upload Files',
      path: '/upload'
    },
    {
      key: 'mapping',
      icon: <TableOutlined />,
      label: 'Column Mapping',
      path: '/mapping'
    },
    {
      key: 'monitoring',
      icon: <BarChartOutlined />,
      label: 'Import Monitoring',
      path: '/monitoring'
    }
  ];

  // Handle menu selection
  const handleMenuSelect = useCallback((key: string) => {
    if (onMenuSelect) {
      onMenuSelect(key);
    }
    // Close mobile menu after selection
    if (responsive.isMobile) {
      setMobileMenuVisible(false);
    }
  }, [onMenuSelect, responsive.isMobile]);

  // User dropdown menu
  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Profile'
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: 'Settings'
    },
    {
      type: 'divider'
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Logout',
      onClick: onLogout
    }
  ];

  // Render navigation menu
  const renderMenu = (mode: 'horizontal' | 'vertical' = 'vertical') => (
    <Menu
      mode={mode}
      selectedKeys={[selectedKey]}
      style={{ 
        border: 'none',
        backgroundColor: 'transparent'
      }}
      items={menuItems.map(item => ({
        key: item.key,
        icon: item.icon,
        label: item.label,
        onClick: () => handleMenuSelect(item.key)
      }))}
    />
  );

  // Mobile header
  const renderMobileHeader = () => (
    <Header
      style={{
        padding: '0 16px',
        background: '#fff',
        borderBottom: '1px solid #f0f0f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <Button
          type="text"
          icon={<MenuOutlined />}
          onClick={() => setMobileMenuVisible(true)}
          style={{ marginRight: '12px' }}
        />
        <Title level={4} style={{ margin: 0, fontSize: '16px' }}>
          {title}
        </Title>
      </div>

      <Space>
        {showNotifications && (
          <Badge count={notificationCount} size="small">
            <Button type="text" icon={<BellOutlined />} />
          </Badge>
        )}
        
        <Dropdown
          menu={{ items: userMenuItems }}
          placement="bottomRight"
          trigger={['click']}
        >
          <Button type="text" style={{ padding: '4px' }}>
            <Avatar size="small" icon={<UserOutlined />} />
          </Button>
        </Dropdown>
      </Space>
    </Header>
  );

  // Desktop header
  const renderDesktopHeader = () => (
    <Header
      style={{
        padding: '0 24px',
        background: '#fff',
        borderBottom: '1px solid #f0f0f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <Title level={3} style={{ margin: 0, marginRight: '24px' }}>
          {title}
        </Title>
      </div>

      <Space size="large">
        {showNotifications && (
          <Badge count={notificationCount} size="small">
            <Button type="text" icon={<BellOutlined />} size="large" />
          </Badge>
        )}
        
        <Dropdown
          menu={{ items: userMenuItems }}
          placement="bottomRight"
          trigger={['click']}
        >
          <Space style={{ cursor: 'pointer' }}>
            <Avatar icon={<UserOutlined />} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '14px', fontWeight: 500 }}>{user.name}</div>
              <div style={{ fontSize: '12px', color: '#999' }}>{user.email}</div>
            </div>
          </Space>
        </Dropdown>
      </Space>
    </Header>
  );

  // Mobile layout
  if (responsive.isMobile) {
    return (
      <Layout style={{ minHeight: '100vh' }}>
        {renderMobileHeader()}
        
        <Content
          style={{
            padding: responsive.getResponsiveValue({
              xs: '12px',
              sm: '16px',
              md: '24px'
            }),
            background: '#f0f2f5',
            overflow: 'auto'
          }}
        >
          {children}
        </Content>

        {/* Mobile Navigation Drawer */}
        <Drawer
          title={
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Navigation</span>
              <Button
                type="text"
                icon={<CloseOutlined />}
                onClick={() => setMobileMenuVisible(false)}
              />
            </div>
          }
          placement="left"
          onClose={() => setMobileMenuVisible(false)}
          open={mobileMenuVisible}
          width={280}
          closable={false}
          styles={{
            body: { padding: 0 }
          }}
        >
          <div style={{ padding: '16px' }}>
            <div style={{ marginBottom: '24px', textAlign: 'center' }}>
              <Avatar size={64} icon={<UserOutlined />} />
              <div style={{ marginTop: '12px' }}>
                <div style={{ fontSize: '16px', fontWeight: 500 }}>{user.name}</div>
                <div style={{ fontSize: '14px', color: '#999' }}>{user.email}</div>
              </div>
            </div>
            
            {renderMenu('vertical')}
          </div>
        </Drawer>

        {/* Back to Top */}
        <BackTop>
          <div
            style={{
              height: 40,
              width: 40,
              lineHeight: '40px',
              borderRadius: 4,
              backgroundColor: '#1890ff',
              color: '#fff',
              textAlign: 'center',
              fontSize: 14
            }}
          >
            <UpOutlined />
          </div>
        </BackTop>
      </Layout>
    );
  }

  // Tablet layout
  if (responsive.isTablet) {
    return (
      <Layout style={{ minHeight: '100vh' }}>
        {renderDesktopHeader()}
        
        <Layout>
          <Sider
            collapsible
            collapsed={collapsed}
            onCollapse={setCollapsed}
            width={240}
            collapsedWidth={80}
            style={{
              background: '#fff',
              borderRight: '1px solid #f0f0f0'
            }}
          >
            <div style={{ padding: collapsed ? '16px 8px' : '16px' }}>
              {renderMenu('vertical')}
            </div>
          </Sider>
          
          <Content
            style={{
              padding: '24px',
              background: '#f0f2f5',
              overflow: 'auto'
            }}
          >
            {children}
          </Content>
        </Layout>
      </Layout>
    );
  }

  // Desktop layout
  return (
    <Layout style={{ minHeight: '100vh' }}>
      {renderDesktopHeader()}
      
      <Layout>
        <Sider
          width={240}
          style={{
            background: '#fff',
            borderRight: '1px solid #f0f0f0'
          }}
        >
          <div style={{ padding: '24px 16px' }}>
            {renderMenu('vertical')}
          </div>
        </Sider>
        
        <Content
          style={{
            padding: '32px',
            background: '#f0f2f5',
            overflow: 'auto'
          }}
        >
          {children}
        </Content>
      </Layout>
      
      <Footer
        style={{
          textAlign: 'center',
          background: '#fff',
          borderTop: '1px solid #f0f0f0',
          padding: '16px 24px'
        }}
      >
        <Text type="secondary">
          ETL Data Import Tool ©2024 Created by Dynamic Reporting System
        </Text>
      </Footer>
    </Layout>
  );
};

export default ResponsiveLayout;