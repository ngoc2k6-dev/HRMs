"use client";

import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
  Cell,
  LabelList
} from 'recharts';

interface ChartWrapperProps {
  data?: any[];
  kind: 'jobTitle' | 'rank' | 'area' | 'seniority' | 'summary' | 'level';
  type?: 'bar' | 'pie'; 
  color?: string;
  percent?: number; // Only for summary
}

const COLORS = ['#3B82F6', '#60A5FA', '#93C5FD', '#BFDBFE', '#DBEAFE'];

const ChartWrapper: React.FC<ChartWrapperProps> = ({ data = [], kind, type = 'bar', color = '#3B82F6', percent }) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
      return <div className="w-full h-full bg-transparent" />;
  }

  const chartAxisColor = '#6B7280';
  const chartGridColor = '#E5E7EB';

  const renderContent = () => {
      if (kind === 'summary') {
         const summaryData = [
            { name: 'Value', value: percent ?? 0 },
            { name: 'Remaining', value: 100 - (percent ?? 0) },
        ];
        const remainingColor = '#F3F4F6';
    
        return (
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={summaryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={22}
                        outerRadius={30}
                        startAngle={90}
                        endAngle={-270}
                        paddingAngle={0}
                        dataKey="value"
                        stroke="none"
                        isAnimationActive={false}
                    >
                        <Cell key="cell-0" fill={color} />
                        <Cell key="cell-1" fill={remainingColor} />
                    </Pie>
                </PieChart>
            </ResponsiveContainer>
        );
      }
    
      const isVertical = kind === 'seniority' || kind === 'level';

      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart 
            data={data} 
            layout={isVertical ? "vertical" : "horizontal"}
            margin={{ top: 20, right: 30, left: isVertical ? 20 : -20, bottom: isVertical ? 0 : 40 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGridColor} />
            <XAxis
              type={isVertical ? "number" : "category"}
              dataKey={isVertical ? undefined : "name"}
              axisLine={false}
              tickLine={false}
              tick={{ fill: chartAxisColor, fontSize: 10 }}
              interval={0}
              angle={isVertical ? 0 : -25}
              textAnchor={isVertical ? "middle" : "end"}
              hide={isVertical}
            />
            <YAxis 
              type={isVertical ? "category" : "number"}
              dataKey={isVertical ? "name" : undefined}
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: chartAxisColor, fontSize: 10 }} 
              width={isVertical ? 70 : 40}
            />
            <Bar 
              dataKey="value" 
              fill={kind === 'rank' ? "#8B5CF6" : (kind === 'area' ? "#60A5FA" : color)} 
              radius={isVertical ? [0, 4, 4, 0] : [4, 4, 0, 0]} 
              barSize={isVertical ? 20 : 30}
              isAnimationActive={false}
            >
                <LabelList 
                    dataKey="value" 
                    position={isVertical ? "right" : "top"} 
                    style={{ fontSize: '10px', fill: chartAxisColor, fontWeight: 'bold' }} 
                />
                {(kind === 'seniority' || kind === 'level') && data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      );
  }

  return (
    <div className="w-full h-full">
        {renderContent()}
    </div>
  );
};

export default ChartWrapper;