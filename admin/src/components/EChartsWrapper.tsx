'use client';

import { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';

interface EChartsWrapperProps {
  option: any;
  style?: React.CSSProperties;
  onEvents?: Record<string, Function>;
}

export default function EChartsWrapper({ option, style, onEvents }: EChartsWrapperProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    // 初始化图表
    chartInstance.current = echarts.init(chartRef.current);
    chartInstance.current.setOption(option);

    // 绑定事件
    if (onEvents) {
      Object.entries(onEvents).forEach(([eventName, handler]) => {
        chartInstance.current?.on(eventName, handler);
      });
    }

    // 响应式
    const handleResize = () => {
      chartInstance.current?.resize();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chartInstance.current?.dispose();
    };
  }, [option]);

  // 更新配置
  useEffect(() => {
    chartInstance.current?.setOption(option, true);
  }, [option]);

  return (
    <div 
      ref={chartRef} 
      style={{ width: '100%', height: '100%', ...style }} 
    />
  );
}