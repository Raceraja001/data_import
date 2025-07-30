import type { ThemeConfig } from 'antd';

export const antdTheme: ThemeConfig = {
  token: {
    // Primary colors
    colorPrimary: '#0ea5e9',
    colorSuccess: '#22c55e',
    colorWarning: '#f59e0b',
    colorError: '#ef4444',
    colorInfo: '#0ea5e9',
    
    // Background colors
    colorBgContainer: '#ffffff',
    colorBgElevated: '#ffffff',
    colorBgLayout: '#f5f5f5',
    
    // Border colors
    colorBorder: '#e5e7eb',
    colorBorderSecondary: '#f3f4f6',
    
    // Text colors
    colorText: '#374151',
    colorTextSecondary: '#6b7280',
    colorTextTertiary: '#9ca3af',
    colorTextQuaternary: '#d1d5db',
    
    // Font
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    fontSize: 14,
    fontSizeHeading1: 32,
    fontSizeHeading2: 24,
    fontSizeHeading3: 20,
    fontSizeHeading4: 16,
    fontSizeHeading5: 14,
    
    // Border radius
    borderRadius: 8,
    borderRadiusLG: 12,
    borderRadiusSM: 6,
    borderRadiusXS: 4,
    
    // Spacing
    padding: 16,
    paddingLG: 24,
    paddingSM: 12,
    paddingXS: 8,
    paddingXXS: 4,
    
    margin: 16,
    marginLG: 24,
    marginSM: 12,
    marginXS: 8,
    marginXXS: 4,
    
    // Box shadow
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
    boxShadowSecondary: '0 4px 12px rgba(0, 0, 0, 0.08)',
    boxShadowTertiary: '0 6px 16px rgba(0, 0, 0, 0.10)',
    
    // Line height
    lineHeight: 1.6,
    lineHeightHeading1: 1.2,
    lineHeightHeading2: 1.3,
    lineHeightHeading3: 1.4,
    lineHeightHeading4: 1.5,
    lineHeightHeading5: 1.5,
    
    // Control height
    controlHeight: 40,
    controlHeightLG: 48,
    controlHeightSM: 32,
    controlHeightXS: 24,
    
    // Motion
    motionDurationFast: '0.1s',
    motionDurationMid: '0.2s',
    motionDurationSlow: '0.3s',
    motionEaseInOut: 'cubic-bezier(0.645, 0.045, 0.355, 1)',
    motionEaseOut: 'cubic-bezier(0.215, 0.61, 0.355, 1)',
    motionEaseIn: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)',
  },
  components: {
    Layout: {
      headerBg: '#ffffff',
      headerHeight: 64,
      headerPadding: '0 24px',
      siderBg: '#ffffff',
      bodyBg: '#f5f5f5',
    },
    Menu: {
      itemBg: 'transparent',
      itemSelectedBg: '#e0f2fe',
      itemSelectedColor: '#0369a1',
      itemHoverBg: '#f0f9ff',
      itemHoverColor: '#0284c7',
      itemActiveBg: '#bae6fd',
      iconSize: 16,
      fontSize: 14,
      itemHeight: 40,
      itemMarginInline: 4,
      itemBorderRadius: 6,
    },
    Button: {
      borderRadius: 8,
      controlHeight: 40,
      controlHeightLG: 48,
      controlHeightSM: 32,
      fontWeight: 500,
      primaryShadow: '0 2px 4px rgba(14, 165, 233, 0.2)',
    },
    Input: {
      borderRadius: 8,
      controlHeight: 40,
      controlHeightLG: 48,
      controlHeightSM: 32,
      paddingInline: 12,
      fontSize: 14,
    },
    Select: {
      borderRadius: 8,
      controlHeight: 40,
      controlHeightLG: 48,
      controlHeightSM: 32,
      fontSize: 14,
    },
    Card: {
      borderRadius: 12,
      paddingLG: 24,
      headerBg: 'transparent',
      headerHeight: 56,
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
    },
    Table: {
      borderRadius: 8,
      headerBg: '#fafafa',
      headerColor: '#374151',
      headerSortActiveBg: '#f3f4f6',
      headerSortHoverBg: '#f9fafb',
      rowHoverBg: '#f0f9ff',
      cellPaddingBlock: 16,
      cellPaddingInline: 16,
      fontSize: 14,
    },
    Modal: {
      borderRadius: 12,
      paddingLG: 24,
      titleFontSize: 18,
      titleLineHeight: 1.4,
    },
    Drawer: {
      borderRadius: 0,
      paddingLG: 24,
    },
    Form: {
      labelFontSize: 14,
      labelColor: '#374151',
      labelRequiredMarkColor: '#ef4444',
      itemMarginBottom: 24,
    },
    Upload: {
      colorPrimary: '#0ea5e9',
      colorPrimaryHover: '#0284c7',
      borderRadius: 8,
    },
    Progress: {
      defaultColor: '#0ea5e9',
      remainingColor: '#f0f0f0',
    },
    Notification: {
      borderRadius: 8,
      paddingLG: 16,
    },
    Message: {
      borderRadius: 8,
      paddingLG: 12,
    },
    Tooltip: {
      borderRadius: 6,
      fontSize: 12,
    },
    Popover: {
      borderRadius: 8,
      paddingLG: 16,
    },
    Tabs: {
      borderRadius: 8,
      cardBg: '#ffffff',
      itemColor: '#6b7280',
      itemSelectedColor: '#0369a1',
      itemHoverColor: '#0284c7',
      itemActiveColor: '#0369a1',
      inkBarColor: '#0ea5e9',
      titleFontSize: 14,
    },
    Steps: {
      colorPrimary: '#0ea5e9',
      titleLineHeight: 1.4,
      descriptionMaxWidth: 200,
    },
  },
};