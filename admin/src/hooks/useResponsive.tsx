'use client';

import { useState, useEffect } from 'react';
import { Grid } from 'antd';

const { useBreakpoint } = Grid;

export interface ResponsiveConfig {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  screenWidth: number;
  columns: number;
  cardSpan: number;
  tableScroll: { x: number };
  chartHeight: number;
}

export function useResponsive(): ResponsiveConfig {
  const screens = useBreakpoint();
  const [screenWidth, setScreenWidth] = useState(0);

  useEffect(() => {
    setScreenWidth(window.innerWidth);
    const handleResize = () => setScreenWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = !screens.md;
  const isTablet = screens.md && !screens.lg;
  const isDesktop = screens.lg || false;

  return {
    isMobile,
    isTablet,
    isDesktop,
    screenWidth,
    columns: isMobile ? 1 : isTablet ? 2 : 4,
    cardSpan: isMobile ? 24 : isTablet ? 12 : 6,
    tableScroll: { x: isMobile ? 400 : isTablet ? 600 : 800 },
    chartHeight: isMobile ? 200 : isTablet ? 250 : 300,
  };
}

// 响应式卡片组件
export function ResponsiveCard({ 
  children, 
  mobileStyle = {}, 
  desktopStyle = {} 
}: { 
  children: React.ReactNode;
  mobileStyle?: React.CSSProperties;
  desktopStyle?: React.CSSProperties;
}) {
  const { isMobile } = useResponsive();

  return (
    <div style={isMobile ? mobileStyle : desktopStyle}>
      {children}
    </div>
  );
}

// 响应式网格布局
export function ResponsiveGrid({ 
  children, 
  mobileColumns = 1, 
  tabletColumns = 2, 
  desktopColumns = 4 
}: { 
  children: React.ReactNode[];
  mobileColumns?: number;
  tabletColumns?: number;
  desktopColumns?: number;
}) {
  const { isMobile, isTablet } = useResponsive();

  const columns = isMobile ? mobileColumns : isTablet ? tabletColumns : desktopColumns;
  const span = 24 / columns;

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      {children.map((child, index) => (
        <div 
          key={index} 
          style={{ 
            width: `calc(${span * 4.16}% - 16px)`,
            minWidth: isMobile ? '100%' : 280,
          }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}

// 移动端底部导航
export function MobileBottomNav({ items }: { items: { key: string; icon: React.ReactNode; label: string }[] }) {
  const { isMobile } = useResponsive();

  if (!isMobile) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      background: '#fff',
      borderTop: '1px solid #f0f0f0',
      display: 'flex',
      justifyContent: 'space-around',
      padding: '8px 0',
      zIndex: 1000,
    }}>
      {items.map(item => (
        <div 
          key={item.key}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            fontSize: 12,
            color: '#666',
          }}
        >
          {item.icon}
          <span style={{ marginTop: 4 }}>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

// 移动端抽屉菜单
export function useMobileDrawer() {
  const [visible, setVisible] = useState(false);
  const { isMobile } = useResponsive();

  return {
    visible,
    open: () => setVisible(true),
    close: () => setVisible(false),
    toggle: () => setVisible(!visible),
    isMobile,
    drawerProps: {
      placement: 'left' as const,
      width: isMobile ? '80%' : 300,
      onClose: () => setVisible(false),
      open: visible,
    },
  };
}