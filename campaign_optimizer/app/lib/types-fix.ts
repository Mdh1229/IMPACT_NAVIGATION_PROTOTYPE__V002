
// Type fixes and exports for enterprise analytics
export * from './types';

// Additional type exports for enterprise dashboard
export interface EnterpriseAnalyticsConfig {
  targetCpa: number;
  selectedDimensions: string[];
  minCpaImprovement: number;
  minVolumeCoverage: number;
  confidenceLevel?: number;
  businessThresholds?: {
    minVolumeThreshold?: number;
    maxRiskLevel?: string;
    requireStatisticalSignificance?: boolean;
  };
}

export interface VisualizationPlaygroundConfig {
  chartType: 'line' | 'bar' | 'pie' | 'scatter' | 'heatmap' | 'funnel';
  xAxis: string;
  yAxis: string;
  groupBy?: string;
  filters?: Array<{
    field: string;
    operator: string;
    value: any;
  }>;
  aggregation?: {
    method: 'sum' | 'avg' | 'count' | 'min' | 'max';
    field?: string;
  };
}

export interface DashboardState {
  selectedTab: string;
  dateRange?: { from: Date; to: Date };
  selectedDimensions: string[];
  targetCpa: number;
  isLoading: boolean;
  showAdvancedFilters: boolean;
}

// Re-export enhanced metrics type with better naming
export type { EnhancedMetrics } from './enhanced-analysis-orchestrator';
export type { AutomatedInsight } from './automated-insights-engine';
export type { ExecutiveReport } from './professional-reporting-engine';
