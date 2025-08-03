/**
 * Responsive App Component
 * 
 * Main app component that adapts its layout and components
 * based on device type and screen size.
 */

import React, { useState, useEffect } from 'react';
import { ConfigProvider, theme } from 'antd';
import { useResponsive } from '../hooks/useResponsive';
import ResponsiveLayout from './ResponsiveLayout';
import FileUpload from './FileUpload';
import MobileFileUpload from './MobileFileUpload';
import ProgressTracker from './ProgressTracker';
import MobileProgressTracker from './MobileProgressTracker';
import ColumnMapper from './ColumnMapper';
import ImportDashboard from './ImportDashboard';
import '../styles/responsive.css';

interface ResponsiveAppProps {
  initialPage?: string;
}

const ResponsiveApp: React.FC<ResponsiveAppProps> = ({
  initialPage = 'upload'
}) => {
  const responsive = useResponsive();
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [darkMode, setDarkMode] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<any>(null);

  // Detect system dark mode preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setDarkMode(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => setDarkMode(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Handle file upload completion
  const handleFileUploaded = (fileInfo: any) => {
    setUploadedFile(fileInfo);
    setSessionId(fileInfo.id);
    
    // Auto-navigate to next step on mobile for better UX
    if (responsive.isMobile) {
      setTimeout(() => {
        setCurrentPage('mapping');
      }, 1000);
    }
  };

  // Handle page navigation
  const handlePageChange = (page: string) => {
    setCurrentPage(page);
  };

  // Render page content based on current page and device type
  const renderPageContent = () => {
    switch (currentPage) {
      case 'upload':
        return responsive.isMobile ? (
          <MobileFileUpload
            onFileUploaded={handleFileUploaded}
            maxFileSize={100}
            allowedFormats={['.xlsx', '.xls']}
          />
        ) : (
          <FileUpload
            onFileUploaded={handleFileUploaded}
            maxFileSize={100}
            allowedFormats={['.xlsx', '.xls']}
          />
        );

      case 'mapping':
        if (!uploadedFile) {
          return (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <h3>No file uploaded</h3>
              <p>Please upload a file first to proceed with column mapping.</p>
            </div>
          );
        }
        
        return (
          <ColumnMapper
            sourceColumns={uploadedFile.metadata?.columnInfo || []}
            targetFields={[]} // Would be loaded from API
            showAutoMapping={!responsive.isMobile} // Simplified on mobile
            showPreview={!responsive.isMobile}
          />
        );

      case 'progress':
        if (!sessionId) {
          return (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <h3>No active session</h3>
              <p>Please start an import process to view progress.</p>
            </div>
          );
        }

        return responsive.isMobile ? (
          <MobileProgressTracker
            sessionId={sessionId}
            authToken={localStorage.getItem('authToken') || ''}
            onComplete={(success) => {
              if (success) {
                setCurrentPage('dashboard');
              }
            }}
          />
        ) : (
          <ProgressTracker
            sessionId={sessionId}
            authToken={localStorage.getItem('authToken') || ''}
            onComplete={(success) => {
              if (success) {
                setCurrentPage('dashboard');
              }
            }}
          />
        );

      case 'dashboard':
        return (
          <ImportDashboard
            refreshInterval={responsive.isMobile ? 10000 : 5000} // Longer interval on mobile
            showRealTimeUpdates={true}
          />
        );

      default:
        return (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <h3>Page not found</h3>
            <p>The requested page could not be found.</p>
          </div>
        );
    }
  };

  // Get responsive theme configuration
  const getThemeConfig = () => {
    const baseConfig = {
      algorithm: darkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
      token: {
        // Responsive font sizes
        fontSize: responsive.getResponsiveValue({
          xs: 12,
          sm: 13,
          md: 14,
          lg: 14,
          xl: 14,
          xxl: 14
        }),
        // Responsive spacing
        padding: responsive.getResponsiveValue({
          xs: 12,
          sm: 16,
          md: 16,
          lg: 24,
          xl: 24,
          xxl: 24
        }),
        // Responsive border radius
        borderRadius: responsive.getResponsiveValue({
          xs: 4,
          sm: 6,
          md: 6,
          lg: 8,
          xl: 8,
          xxl: 8
        }),
        // Touch-friendly sizes on mobile
        controlHeight: responsive.isMobile ? 44 : 32,
        controlHeightSM: responsive.isMobile ? 36 : 24,
        controlHeightLG: responsive.isMobile ? 52 : 40
      },
      components: {
        // Button responsive styles
        Button: {
          paddingInline: responsive.isMobile ? 20 : 16,
          paddingBlock: responsive.isMobile ? 8 : 4
        },
        // Input responsive styles
        Input: {
          paddingInline: responsive.isMobile ? 16 : 12,
          paddingBlock: responsive.isMobile ? 12 : 8
        },
        // Card responsive styles
        Card: {
          paddingLG: responsive.getResponsiveValue({
            xs: 16,
            sm: 20,
            md: 24,
            lg: 24,
            xl: 24,
            xxl: 24
          })
        },
        // Table responsive styles
        Table: {
          cellPaddingBlock: responsive.isMobile ? 12 : 16,
          cellPaddingInline: responsive.isMobile ? 8 : 16,
          fontSize: responsive.isMobile ? 12 : 14
        },
        // Modal responsive styles
        Modal: {
          padding: responsive.isMobile ? 16 : 24,
          paddingLG: responsive.isMobile ? 20 : 32
        }
      }
    };

    return baseConfig;
  };

  // Add responsive classes to body
  useEffect(() => {
    const body = document.body;
    
    // Remove existing responsive classes
    body.classList.remove('mobile-device', 'tablet-device', 'desktop-device', 'touch-device');
    
    // Add current device classes
    if (responsive.isMobile) {
      body.classList.add('mobile-device');
    } else if (responsive.isTablet) {
      body.classList.add('tablet-device');
    } else {
      body.classList.add('desktop-device');
    }
    
    if (responsive.isTouchDevice) {
      body.classList.add('touch-device');
    }
    
    // Add orientation class
    body.classList.remove('landscape-orientation', 'portrait-orientation');
    body.classList.add(responsive.isLandscape ? 'landscape-orientation' : 'portrait-orientation');
    
  }, [responsive.isMobile, responsive.isTablet, responsive.isDesktop, responsive.isTouchDevice, responsive.isLandscape]);

  return (
    <ConfigProvider theme={getThemeConfig()}>
      <div className="responsive-app">
        <ResponsiveLayout
          title="ETL Data Import Tool"
          selectedKey={currentPage}
          onMenuSelect={handlePageChange}
          showNotifications={true}
          notificationCount={0}
          user={{
            name: 'John Doe',
            email: 'john@example.com'
          }}
          onLogout={() => {
            localStorage.removeItem('authToken');
            window.location.href = '/login';
          }}
        >
          <div className={`page-content ${responsive.isMobile ? 'mobile-optimized' : ''}`}>
            {renderPageContent()}
          </div>
        </ResponsiveLayout>
      </div>
    </ConfigProvider>
  );
};

export default ResponsiveApp;