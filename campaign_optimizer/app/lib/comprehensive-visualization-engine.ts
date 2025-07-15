
// Comprehensive Visualization Engine - Premium Charts & Interactive Playground
'use client';

import { CampaignData } from './types';
import { EnhancedMetrics } from './enhanced-analysis-orchestrator';

// ===== CHART CONFIGURATION TYPES =====

export type ChartType = 
  | 'line' | 'bar' | 'pie' | 'scatter' | 'heatmap' | 'funnel' | 'sankey' 
  | 'box' | 'violin' | 'regression' | 'correlation_matrix' | 'decision_tree'
  | 'time_series' | 'distribution' | 'waterfall' | 'gauge' | 'treemap';

export interface VisualizationConfig {
  type: ChartType;
  title: string;
  description?: string;
  xAxis: {
    field: string;
    label: string;
    type: 'categorical' | 'numerical' | 'temporal';
    format?: 'currency' | 'percentage' | 'number' | 'date';
  };
  yAxis: {
    field: string;
    label: string;
    type: 'categorical' | 'numerical';
    format?: 'currency' | 'percentage' | 'number';
  };
  groupBy?: {
    field: string;
    label: string;
    maxGroups?: number;
  };
  filters?: Array<{
    field: string;
    operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains' | 'in';
    value: any;
  }>;
  aggregation?: {
    method: 'sum' | 'average' | 'median' | 'count' | 'min' | 'max' | 'std_dev';
    field?: string;
  };
  colorScheme?: string[];
  interactive?: boolean;
  showTrendLine?: boolean;
  showConfidenceBands?: boolean;
  aspectRatio?: string; // e.g., "16:9", "4:3", "1:1"
}

export interface ProcessedVisualizationData {
  data: any[];
  chartConfig: any;
  insights: ChartInsight[];
  statistics: ChartStatistics;
}

export interface ChartInsight {
  type: 'trend' | 'outlier' | 'correlation' | 'anomaly' | 'pattern';
  title: string;
  description: string;
  significance: 'high' | 'medium' | 'low';
  metric?: {
    value: number;
    format: string;
  };
}

export interface ChartStatistics {
  dataPoints: number;
  dateRange?: { start: Date; end: Date };
  valueRange?: { min: number; max: number };
  correlation?: number;
  trend?: { slope: number; direction: 'up' | 'down' | 'stable' };
  outliers?: number;
  r2?: number;
}

// ===== COLOR SCHEMES =====

export const COLOR_SCHEMES = {
  enterprise: ['#60B5FF', '#FF9149', '#FF9898', '#FF90BB', '#FF6363', '#80D8C3', '#A19AD3', '#72BF78'],
  gradient_blue: ['#E3F2FD', '#BBDEFB', '#90CAF9', '#64B5F6', '#42A5F5', '#2196F3', '#1E88E5', '#1976D2'],
  gradient_green: ['#E8F5E8', '#C8E6C9', '#A5D6A7', '#81C784', '#66BB6A', '#4CAF50', '#43A047', '#388E3C'],
  performance: ['#4CAF50', '#8BC34A', '#CDDC39', '#FFEB3B', '#FFC107', '#FF9800', '#FF5722', '#F44336'],
  risk: ['#F44336', '#FF5722', '#FF9800', '#FFC107', '#FFEB3B', '#CDDC39', '#8BC34A', '#4CAF50'],
  categorical: ['#60B5FF', '#FF9149', '#72BF78', '#FF9898', '#A19AD3', '#80D8C3', '#FF90BB', '#FF6363']
} as const;

// ===== DATA PROCESSING FUNCTIONS =====

/**
 * Process campaign data for visualization
 */
export function processDataForVisualization(
  data: CampaignData[],
  config: VisualizationConfig
): ProcessedVisualizationData {
  // Apply filters first
  let filteredData = applyFilters(data, config.filters || []);
  
  // Group and aggregate data
  const aggregatedData = aggregateData(filteredData, config);
  
  // Generate chart-specific configuration
  const chartConfig = generateChartConfig(config, aggregatedData);
  
  // Extract insights
  const insights = extractInsights(aggregatedData, config);
  
  // Calculate statistics
  const statistics = calculateChartStatistics(aggregatedData, config);
  
  return {
    data: aggregatedData,
    chartConfig,
    insights,
    statistics
  };
}

function applyFilters(data: CampaignData[], filters: VisualizationConfig['filters']): CampaignData[] {
  if (!filters?.length) return data;
  
  return data.filter(row => {
    return filters.every(filter => {
      const fieldValue = (row as any)[filter.field];
      
      switch (filter.operator) {
        case 'equals':
          return fieldValue === filter.value;
        case 'not_equals':
          return fieldValue !== filter.value;
        case 'greater_than':
          return Number(fieldValue) > Number(filter.value);
        case 'less_than':
          return Number(fieldValue) < Number(filter.value);
        case 'contains':
          return String(fieldValue).toLowerCase().includes(String(filter.value).toLowerCase());
        case 'in':
          return Array.isArray(filter.value) && filter.value.includes(fieldValue);
        default:
          return true;
      }
    });
  });
}

function aggregateData(data: CampaignData[], config: VisualizationConfig): any[] {
  // Group by specified field if groupBy is configured
  if (config.groupBy) {
    const groups = new Map<string, CampaignData[]>();
    
    data.forEach(row => {
      const groupValue = String((row as any)[config.groupBy!.field] || 'Unknown');
      if (!groups.has(groupValue)) {
        groups.set(groupValue, []);
      }
      groups.get(groupValue)!.push(row);
    });
    
    // Limit groups if specified
    const groupEntries = Array.from(groups.entries());
    if (config.groupBy.maxGroups && groupEntries.length > config.groupBy.maxGroups) {
      // Sort by group size and take top N
      groupEntries.sort((a, b) => b[1].length - a[1].length);
      groupEntries.splice(config.groupBy.maxGroups);
    }
    
    return groupEntries.map(([groupValue, groupData]) => {
      const aggregated = aggregateMetrics(groupData, config);
      return {
        ...aggregated,
        [config.groupBy!.field]: groupValue,
        group: groupValue,
        count: groupData.length
      };
    });
  } else {
    // For non-grouped visualizations, create time series or individual points
    if (config.xAxis.type === 'temporal') {
      return createTimeSeries(data, config);
    } else {
      return data.map(row => transformRowForChart(row, config));
    }
  }
}

function aggregateMetrics(data: CampaignData[], config: VisualizationConfig): any {
  const method = config.aggregation?.method || 'sum';
  const field = config.aggregation?.field || config.yAxis.field;
  
  const values = data.map(row => Number((row as any)[field]) || 0);
  
  let aggregatedValue: number;
  switch (method) {
    case 'sum':
      aggregatedValue = values.reduce((sum, val) => sum + val, 0);
      break;
    case 'average':
      aggregatedValue = values.reduce((sum, val) => sum + val, 0) / values.length;
      break;
    case 'median':
      const sorted = [...values].sort((a, b) => a - b);
      aggregatedValue = sorted[Math.floor(sorted.length / 2)];
      break;
    case 'count':
      aggregatedValue = data.length;
      break;
    case 'min':
      aggregatedValue = Math.min(...values);
      break;
    case 'max':
      aggregatedValue = Math.max(...values);
      break;
    case 'std_dev':
      const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
      const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
      aggregatedValue = Math.sqrt(variance);
      break;
    default:
      aggregatedValue = values.reduce((sum, val) => sum + val, 0);
  }
  
  // Calculate additional metrics
  const totalRevenue = data.reduce((sum, row) => sum + (row.revenue || 0), 0);
  const totalVolume = data.reduce((sum, row) => sum + (row.volume || 0), 0);
  const totalSales = data.reduce((sum, row) => sum + (row.salesConversions || 0), 0);
  
  const cpa = totalSales > 0 ? totalRevenue / totalSales : totalRevenue;
  const conversionRate = totalVolume > 0 ? (totalSales / totalVolume) * 100 : 0;
  const avgBid = totalVolume > 0 ? totalRevenue / totalVolume : 0;
  
  return {
    [config.yAxis.field]: aggregatedValue,
    [config.xAxis.field]: data[0] ? (data[0] as any)[config.xAxis.field] : '',
    totalRevenue,
    totalVolume,
    totalSales,
    cpa,
    conversionRate,
    avgBid,
    count: data.length
  };
}

function createTimeSeries(data: CampaignData[], config: VisualizationConfig): any[] {
  // Group by date
  const dateGroups = new Map<string, CampaignData[]>();
  
  data.forEach(row => {
    const dateKey = row.date.toISOString().split('T')[0];
    if (!dateGroups.has(dateKey)) {
      dateGroups.set(dateKey, []);
    }
    dateGroups.get(dateKey)!.push(row);
  });
  
  // Sort by date and aggregate
  return Array.from(dateGroups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, dayData]) => {
      const aggregated = aggregateMetrics(dayData, config);
      return {
        ...aggregated,
        date: new Date(dateKey),
        dateStr: dateKey
      };
    });
}

function transformRowForChart(row: CampaignData, config: VisualizationConfig): any {
  const result: any = {
    x: (row as any)[config.xAxis.field],
    y: (row as any)[config.yAxis.field],
    originalRow: row
  };
  
  // Add computed metrics
  result.cpa = row.salesConversions > 0 ? row.revenue / row.salesConversions : row.revenue;
  result.conversionRate = row.volume && row.volume > 0 ? (row.salesConversions / row.volume) * 100 : 0;
  result.avgBid = row.volume && row.volume > 0 ? row.revenue / row.volume : 0;
  
  return result;
}

// ===== CHART CONFIGURATION GENERATION =====

function generateChartConfig(config: VisualizationConfig, data: any[]): any {
  const baseConfig = {
    type: config.type,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      title: {
        display: !!config.title,
        text: config.title,
        font: { size: 16, weight: 'bold' },
        padding: 20
      },
      legend: {
        display: true,
        position: 'top' as const,
        labels: { fontSize: 11, usePointStyle: true }
      },
      tooltip: {
        enabled: true,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        titleColor: 'white',
        bodyColor: 'white',
        borderColor: 'rgba(255, 255, 255, 0.2)',
        borderWidth: 1
      }
    },
    scales: generateScaleConfig(config, data),
    elements: {
      point: { radius: 4, hoverRadius: 6 },
      line: { borderWidth: 2, tension: 0.1 }
    }
  };
  
  // Add chart-specific configurations
  switch (config.type) {
    case 'scatter':
      return {
        ...baseConfig,
        elements: {
          ...baseConfig.elements,
          point: { radius: 6, hoverRadius: 8 }
        }
      };
    
    case 'bar':
      return {
        ...baseConfig,
        elements: {
          bar: { borderWidth: 1, borderRadius: 4 }
        }
      };
    
    default:
      return baseConfig;
  }
}

function generateScaleConfig(config: VisualizationConfig, data: any[]): any {
  const scales: any = {};
  
  // X-axis configuration
  scales.x = {
    display: true,
    title: {
      display: true,
      text: config.xAxis.label,
      font: { size: 12, weight: 'bold' }
    },
    grid: { display: true, color: 'rgba(0, 0, 0, 0.1)' }
  };
  
  // Configure X-axis based on type
  if (config.xAxis.type === 'temporal') {
    scales.x.type = 'time';
    scales.x.time = {
      displayFormats: {
        day: 'MMM DD',
        week: 'MMM DD',
        month: 'MMM YYYY'
      }
    };
  }
  
  // Y-axis configuration
  scales.y = {
    display: true,
    title: {
      display: true,
      text: config.yAxis.label,
      font: { size: 12, weight: 'bold' }
    },
    grid: { display: true, color: 'rgba(0, 0, 0, 0.1)' },
    beginAtZero: true
  };
  
  // Add formatting for currency/percentage
  if (config.yAxis.format === 'currency') {
    scales.y.ticks = {
      callback: (value: number) => `$${value.toLocaleString()}`
    };
  } else if (config.yAxis.format === 'percentage') {
    scales.y.ticks = {
      callback: (value: number) => `${value.toFixed(1)}%`
    };
  }
  
  return scales;
}

// ===== INSIGHT EXTRACTION =====

function extractInsights(data: any[], config: VisualizationConfig): ChartInsight[] {
  const insights: ChartInsight[] = [];
  
  if (data.length < 2) return insights;
  
  // Extract trend insights for time series
  if (config.xAxis.type === 'temporal' && data.length > 3) {
    const trendInsight = extractTrendInsight(data, config);
    if (trendInsight) insights.push(trendInsight);
  }
  
  // Extract outlier insights
  const outlierInsight = extractOutlierInsight(data, config);
  if (outlierInsight) insights.push(outlierInsight);
  
  // Extract performance insights
  const performanceInsight = extractPerformanceInsight(data, config);
  if (performanceInsight) insights.push(performanceInsight);
  
  // Extract correlation insights for scatter plots
  if (config.type === 'scatter') {
    const correlationInsight = extractCorrelationInsight(data, config);
    if (correlationInsight) insights.push(correlationInsight);
  }
  
  return insights.slice(0, 3); // Limit to top 3 insights
}

function extractTrendInsight(data: any[], config: VisualizationConfig): ChartInsight | null {
  const yValues = data.map((d, i) => ({ x: i, y: Number(d[config.yAxis.field]) || 0 }));
  
  if (yValues.length < 3) return null;
  
  // Simple linear regression for trend
  const n = yValues.length;
  const sumX = yValues.reduce((sum, p) => sum + p.x, 0);
  const sumY = yValues.reduce((sum, p) => sum + p.y, 0);
  const sumXY = yValues.reduce((sum, p) => sum + p.x * p.y, 0);
  const sumXX = yValues.reduce((sum, p) => sum + p.x * p.x, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const meanY = sumY / n;
  const percentChange = Math.abs(slope / meanY) * 100;
  
  if (percentChange < 5) return null; // Not significant enough
  
  const direction = slope > 0 ? 'increasing' : 'decreasing';
  const significance = percentChange > 20 ? 'high' : percentChange > 10 ? 'medium' : 'low';
  
  return {
    type: 'trend',
    title: `${direction === 'increasing' ? 'Upward' : 'Downward'} Trend Detected`,
    description: `${config.yAxis.label} is ${direction} by ${percentChange.toFixed(1)}% over the time period.`,
    significance,
    metric: {
      value: percentChange,
      format: 'percentage'
    }
  };
}

function extractOutlierInsight(data: any[], config: VisualizationConfig): ChartInsight | null {
  const values = data.map(d => Number(d[config.yAxis.field]) || 0);
  
  if (values.length < 4) return null;
  
  // Calculate IQR for outlier detection
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  
  const outliers = values.filter(val => val < lowerBound || val > upperBound);
  
  if (outliers.length === 0) return null;
  
  const outlierPercentage = (outliers.length / values.length) * 100;
  
  return {
    type: 'outlier',
    title: `${outliers.length} Outlier${outliers.length > 1 ? 's' : ''} Detected`,
    description: `${outlierPercentage.toFixed(1)}% of data points are statistical outliers that may need investigation.`,
    significance: outlierPercentage > 10 ? 'high' : outlierPercentage > 5 ? 'medium' : 'low',
    metric: {
      value: outliers.length,
      format: 'number'
    }
  };
}

function extractPerformanceInsight(data: any[], config: VisualizationConfig): ChartInsight | null {
  if (!config.groupBy) return null;
  
  // Find best and worst performing groups
  const sorted = [...data].sort((a, b) => {
    const aVal = Number(a[config.yAxis.field]) || 0;
    const bVal = Number(b[config.yAxis.field]) || 0;
    return config.yAxis.field === 'cpa' ? aVal - bVal : bVal - aVal; // CPA: lower is better
  });
  
  if (sorted.length < 2) return null;
  
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  
  const bestValue = Number(best[config.yAxis.field]) || 0;
  const worstValue = Number(worst[config.yAxis.field]) || 0;
  
  if (bestValue === worstValue) return null;
  
  const improvement = config.yAxis.field === 'cpa' 
    ? ((worstValue - bestValue) / worstValue) * 100
    : ((bestValue - worstValue) / worstValue) * 100;
  
  return {
    type: 'pattern',
    title: `Performance Gap Identified`,
    description: `${best[config.groupBy.field]} outperforms ${worst[config.groupBy.field]} by ${improvement.toFixed(1)}% in ${config.yAxis.label}.`,
    significance: improvement > 50 ? 'high' : improvement > 25 ? 'medium' : 'low',
    metric: {
      value: improvement,
      format: 'percentage'
    }
  };
}

function extractCorrelationInsight(data: any[], config: VisualizationConfig): ChartInsight | null {
  const xValues = data.map(d => Number(d[config.xAxis.field]) || 0);
  const yValues = data.map(d => Number(d[config.yAxis.field]) || 0);
  
  if (xValues.length < 3) return null;
  
  // Calculate Pearson correlation
  const n = xValues.length;
  const sumX = xValues.reduce((sum, val) => sum + val, 0);
  const sumY = yValues.reduce((sum, val) => sum + val, 0);
  const sumXY = xValues.reduce((sum, val, i) => sum + val * yValues[i], 0);
  const sumXX = xValues.reduce((sum, val) => sum + val * val, 0);
  const sumYY = yValues.reduce((sum, val) => sum + val * val, 0);
  
  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));
  
  if (denominator === 0) return null;
  
  const correlation = numerator / denominator;
  const absCorrelation = Math.abs(correlation);
  
  if (absCorrelation < 0.3) return null; // Not significant enough
  
  const direction = correlation > 0 ? 'positive' : 'negative';
  const strength = absCorrelation > 0.7 ? 'strong' : absCorrelation > 0.5 ? 'moderate' : 'weak';
  const significance = absCorrelation > 0.7 ? 'high' : absCorrelation > 0.5 ? 'medium' : 'low';
  
  return {
    type: 'correlation',
    title: `${strength} ${direction} correlation found`,
    description: `${config.xAxis.label} and ${config.yAxis.label} show a ${strength} ${direction} correlation (r=${correlation.toFixed(2)}).`,
    significance,
    metric: {
      value: absCorrelation,
      format: 'number'
    }
  };
}

// ===== STATISTICS CALCULATION =====

function calculateChartStatistics(data: any[], config: VisualizationConfig): ChartStatistics {
  const statistics: ChartStatistics = {
    dataPoints: data.length
  };
  
  // Date range for temporal data
  if (config.xAxis.type === 'temporal' && data.length > 0) {
    const dates = data.map(d => new Date(d.date || d[config.xAxis.field])).filter(d => !isNaN(d.getTime()));
    if (dates.length > 0) {
      statistics.dateRange = {
        start: new Date(Math.min(...dates.map(d => d.getTime()))),
        end: new Date(Math.max(...dates.map(d => d.getTime())))
      };
    }
  }
  
  // Value range
  const yValues = data.map(d => Number(d[config.yAxis.field]) || 0).filter(v => !isNaN(v));
  if (yValues.length > 0) {
    statistics.valueRange = {
      min: Math.min(...yValues),
      max: Math.max(...yValues)
    };
  }
  
  // Correlation for scatter plots
  if (config.type === 'scatter' && data.length > 2) {
    const xValues = data.map(d => Number(d[config.xAxis.field]) || 0);
    const yValues = data.map(d => Number(d[config.yAxis.field]) || 0);
    statistics.correlation = calculateCorrelation(xValues, yValues);
  }
  
  // Trend analysis for time series
  if (config.xAxis.type === 'temporal' && data.length > 2) {
    const trend = calculateTrend(data, config.yAxis.field);
    statistics.trend = trend;
  }
  
  // Outlier count
  statistics.outliers = countOutliers(yValues);
  
  return statistics;
}

function calculateCorrelation(x: number[], y: number[]): number | undefined {
  if (x.length !== y.length || x.length < 2) return undefined;
  
  const n = x.length;
  const sumX = x.reduce((sum, val) => sum + val, 0);
  const sumY = y.reduce((sum, val) => sum + val, 0);
  const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
  const sumXX = x.reduce((sum, val) => sum + val * val, 0);
  const sumYY = y.reduce((sum, val) => sum + val * val, 0);
  
  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));
  
  return denominator === 0 ? 0 : numerator / denominator;
}

function calculateTrend(data: any[], field: string): { slope: number; direction: 'up' | 'down' | 'stable' } {
  const values = data.map((d, i) => ({ x: i, y: Number(d[field]) || 0 }));
  
  if (values.length < 2) return { slope: 0, direction: 'stable' };
  
  const n = values.length;
  const sumX = values.reduce((sum, p) => sum + p.x, 0);
  const sumY = values.reduce((sum, p) => sum + p.y, 0);
  const sumXY = values.reduce((sum, p) => sum + p.x * p.y, 0);
  const sumXX = values.reduce((sum, p) => sum + p.x * p.x, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  
  const direction: 'up' | 'down' | 'stable' = 
    Math.abs(slope) < 0.1 ? 'stable' :
    slope > 0 ? 'up' : 'down';
  
  return { slope, direction };
}

function countOutliers(values: number[]): number {
  if (values.length < 4) return 0;
  
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  
  return values.filter(val => val < lowerBound || val > upperBound).length;
}

// ===== PRESET CONFIGURATIONS =====

export const PRESET_VISUALIZATIONS = {
  cpa_by_state: {
    type: 'bar' as ChartType,
    title: 'CPA Performance by State',
    xAxis: { field: 'state', label: 'State', type: 'categorical' as const },
    yAxis: { field: 'cpa', label: 'Cost Per Acquisition', type: 'numerical' as const, format: 'currency' as const },
    groupBy: { field: 'state', label: 'State', maxGroups: 15 },
    aggregation: { method: 'average' as const, field: 'cpa' },
    colorScheme: COLOR_SCHEMES.performance
  },
  
  conversion_trend: {
    type: 'line' as ChartType,
    title: 'Conversion Rate Trend Over Time',
    xAxis: { field: 'date', label: 'Date', type: 'temporal' as const },
    yAxis: { field: 'conversionRate', label: 'Conversion Rate (%)', type: 'numerical' as const, format: 'percentage' as const },
    aggregation: { method: 'average' as const, field: 'conversionRate' },
    showTrendLine: true,
    colorScheme: COLOR_SCHEMES.enterprise
  },
  
  volume_vs_cpa: {
    type: 'scatter' as ChartType,
    title: 'Volume vs CPA Analysis',
    xAxis: { field: 'totalVolume', label: 'Traffic Volume', type: 'numerical' as const },
    yAxis: { field: 'cpa', label: 'Cost Per Acquisition', type: 'numerical' as const, format: 'currency' as const },
    showTrendLine: true,
    colorScheme: COLOR_SCHEMES.enterprise
  },
  
  channel_performance: {
    type: 'pie' as ChartType,
    title: 'Revenue Distribution by Channel',
    xAxis: { field: 'channel', label: 'Channel', type: 'categorical' as const },
    yAxis: { field: 'totalRevenue', label: 'Revenue', type: 'numerical' as const, format: 'currency' as const },
    groupBy: { field: 'channel', label: 'Channel', maxGroups: 8 },
    aggregation: { method: 'sum' as const, field: 'totalRevenue' },
    colorScheme: COLOR_SCHEMES.categorical
  }
} as const;

export default {
  processDataForVisualization,
  COLOR_SCHEMES,
  PRESET_VISUALIZATIONS
};
