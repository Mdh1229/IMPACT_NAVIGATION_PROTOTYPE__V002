
'use client';

// Enhanced Comprehensive Analysis Interface
// Sophisticated interface that orchestrates all analysis components and provides
// guided workflow, real-time progress, interactive visualizations, and comprehensive reporting

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  Pause, 
  BarChart3, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  Download, 
  Eye,
  Filter,
  Search,
  RefreshCw,
  Brain,
  Target,
  Zap,
  FileText,
  PieChart as PieChartIcon,
  Activity,
  Globe,
  Calendar,
  Users,
  DollarSign,
  ArrowRight,
  ArrowDown,
  ChevronRight,
  Settings,
  Info,
  X,
  Maximize2,
  ExternalLink
} from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter
} from 'recharts';

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

interface AnalysisState {
  status: 'idle' | 'running' | 'completed' | 'failed';
  currentPhase?: string;
  progress: number;
  results?: any;
  errors: string[];
  warnings: string[];
  startTime?: Date;
  endTime?: Date;
}

interface FilterState {
  dimensions: string[];
  dateRange: [Date, Date] | null;
  impactLevel: string[];
  confidenceThreshold: number;
  searchQuery: string;
}

interface ViewState {
  activeTab: string;
  selectedKpi: string;
  selectedInsight?: string;
  selectedReport?: string;
  chartFilters: Record<string, any>;
  expandedSections: Set<string>;
}

interface AnalysisConfig {
  targetCpa: number;
  minCpaImprovement: number;
  minVolumeCoverage: number;
  selectedDimensions: string[];
  businessThresholds?: {
    minVolumeThreshold?: number;
    maxRiskLevel?: string;
    requireStatisticalSignificance?: boolean;
  };
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function EnhancedComprehensiveAnalysisInterface() {
  // Core state
  const [analysisState, setAnalysisState] = useState<AnalysisState>({
    status: 'idle',
    progress: 0,
    errors: [],
    warnings: []
  });

  const [filterState, setFilterState] = useState<FilterState>({
    dimensions: [],
    dateRange: null,
    impactLevel: ['critical', 'high'],
    confidenceThreshold: 80,
    searchQuery: ''
  });

  const [viewState, setViewState] = useState<ViewState>({
    activeTab: 'overview',
    selectedKpi: 'cpa',
    chartFilters: {},
    expandedSections: new Set(['executive-summary'])
  });

  const [config, setConfig] = useState<AnalysisConfig>({
    targetCpa: 250,
    minCpaImprovement: 5,
    minVolumeCoverage: 5,
    selectedDimensions: ['state', 'hour', 'weekday', 'age', 'deviceType']
  });

  // Simulated data - in production, this would come from props or API
  const mockResults = useMemo(() => ({
    multiDimensionalResults: {
      nestedAnalysis: [
        {
          dimension: 'state',
          value: 'CA',
          currentCpa: 180,
          expectedCpaChange: -25,
          businessPriorityScore: 95,
          volumeCoveragePercent: 15,
          riskLevel: 'SAFE',
          pValue: 0.001,
          totalVolume: 1250,
          totalRevenue: 225000
        },
        {
          dimension: 'hour',
          value: '14',
          currentCpa: 320,
          expectedCpaChange: -18,
          businessPriorityScore: 87,
          volumeCoveragePercent: 8,
          riskLevel: 'MODERATE',
          pValue: 0.015,
          totalVolume: 890,
          totalRevenue: 284800
        },
        {
          dimension: 'age',
          value: '35-44',
          currentCpa: 198,
          expectedCpaChange: -22,
          businessPriorityScore: 82,
          volumeCoveragePercent: 12,
          riskLevel: 'SAFE',
          pValue: 0.008,
          totalVolume: 1100,
          totalRevenue: 217800
        }
      ],
      summary: {
        totalHierarchicalSegments: 156,
        significantInteractions: 23,
        actionableCohorts: 8,
        totalInsights: 45,
        analysisDepth: 3
      }
    },
    automatedInsights: {
      insights: [
        {
          id: 'insight_1',
          type: 'optimization_opportunity',
          title: 'Major CPA Optimization Opportunity in California',
          description: 'California segment shows 25% CPA improvement potential with 15% volume coverage',
          impact: 'critical',
          confidence: 95,
          urgency: 'immediate',
          businessImpact: {
            revenueImpact: 56250,
            timeToValue: '1-2 weeks'
          },
          recommendations: [
            {
              action: 'Apply 25% bid reduction',
              implementation: 'Gradual rollout over 5 days',
              effort: 'low'
            }
          ]
        },
        {
          id: 'insight_2',
          type: 'performance_anomaly',
          title: 'Afternoon Performance Anomaly Detected',
          description: 'Hour 14 shows unusual CPA spikes requiring investigation',
          impact: 'high',
          confidence: 87,
          urgency: 'short_term',
          businessImpact: {
            revenueImpact: 35420,
            timeToValue: '1 week'
          }
        }
      ],
      summary: {
        totalInsights: 12,
        criticalInsights: 3,
        highImpactInsights: 7,
        immediateActions: 4,
        totalPotentialValue: 156780,
        avgConfidence: 88
      }
    },
    visualizationResults: {
      suites: [],
      totalCharts: 45,
      recommendedViews: ['primary_cpa', 'volume_performance_cpa', 'geographic_cpa']
    }
  }), []);

  // ============================================================================
  // ANALYSIS ORCHESTRATION
  // ============================================================================

  const runAnalysis = useCallback(async () => {
    setAnalysisState(prev => ({
      ...prev,
      status: 'running',
      progress: 0,
      startTime: new Date(),
      errors: [],
      warnings: []
    }));

    // Simulate analysis phases
    const phases = [
      { name: 'data_ingestion', duration: 1000, progress: 15 },
      { name: 'business_filtering', duration: 2000, progress: 35 },
      { name: 'statistical_analysis', duration: 3000, progress: 65 },
      { name: 'recommendation_generation', duration: 2000, progress: 100 }
    ];

    try {
      for (const phase of phases) {
        setAnalysisState(prev => ({
          ...prev,
          currentPhase: phase.name,
          progress: phase.progress
        }));
        
        await new Promise(resolve => setTimeout(resolve, phase.duration));
      }

      setAnalysisState(prev => ({
        ...prev,
        status: 'completed',
        endTime: new Date(),
        results: mockResults,
        currentPhase: undefined
      }));
    } catch (error) {
      setAnalysisState(prev => ({
        ...prev,
        status: 'failed',
        errors: [error instanceof Error ? error.message : 'Analysis failed']
      }));
    }
  }, [mockResults]);

  // ============================================================================
  // FILTERING AND SEARCH
  // ============================================================================

  const filteredInsights = useMemo(() => {
    if (!analysisState.results?.automatedInsights?.insights) return [];
    
    return analysisState.results.automatedInsights.insights.filter((insight: any) => {
      // Impact level filter
      if (!filterState.impactLevel.includes(insight.impact)) return false;
      
      // Confidence threshold filter
      if (insight.confidence < filterState.confidenceThreshold) return false;
      
      // Search query filter
      if (filterState.searchQuery) {
        const query = filterState.searchQuery.toLowerCase();
        return insight.title.toLowerCase().includes(query) ||
               insight.description.toLowerCase().includes(query);
      }
      
      return true;
    });
  }, [analysisState.results, filterState]);

  const filteredSegments = useMemo(() => {
    if (!analysisState.results?.multiDimensionalResults?.nestedAnalysis) return [];
    
    return analysisState.results.multiDimensionalResults.nestedAnalysis.filter((segment: any) => {
      // Dimension filter
      if (filterState.dimensions.length > 0 && 
          !filterState.dimensions.includes(segment.dimension)) return false;
      
      // Search query filter
      if (filterState.searchQuery) {
        const query = filterState.searchQuery.toLowerCase();
        return segment.dimension.toLowerCase().includes(query) ||
               segment.value.toLowerCase().includes(query);
      }
      
      return true;
    });
  }, [analysisState.results, filterState]);

  // ============================================================================
  // RENDER METHODS
  // ============================================================================

  const renderAnalysisProgress = () => (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Analysis Progress
          {analysisState.status === 'running' && (
            <RefreshCw className="h-4 w-4 animate-spin ml-auto" />
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">
              {analysisState.currentPhase ? 
                `Phase: ${analysisState.currentPhase.replace('_', ' ').toUpperCase()}` : 
                'Ready to analyze'
              }
            </span>
            <span className="text-sm text-muted-foreground">
              {analysisState.progress}%
            </span>
          </div>
          
          <Progress value={analysisState.progress} className="h-2" />
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                analysisState.progress >= 15 ? 'bg-green-500' : 'bg-gray-300'
              }`} />
              <span>Data Ingestion</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                analysisState.progress >= 35 ? 'bg-green-500' : 'bg-gray-300'
              }`} />
              <span>Business Filtering</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                analysisState.progress >= 65 ? 'bg-green-500' : 'bg-gray-300'
              }`} />
              <span>Statistical Analysis</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                analysisState.progress >= 100 ? 'bg-green-500' : 'bg-gray-300'
              }`} />
              <span>Recommendations</span>
            </div>
          </div>
          
          {analysisState.status === 'idle' && (
            <Button onClick={runAnalysis} className="w-full">
              <Play className="h-4 w-4 mr-2" />
              Start Comprehensive Analysis
            </Button>
          )}
          
          {analysisState.status === 'completed' && (
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle className="h-4 w-4" />
              <span className="text-sm font-medium">
                Analysis completed successfully
              </span>
            </div>
          )}
          
          {analysisState.errors.length > 0 && (
            <div className="space-y-2">
              {analysisState.errors.map((error, index) => (
                <div key={index} className="flex items-center gap-2 text-red-600">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="text-sm">{error}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );

  const renderExecutiveSummary = () => (
    <div className="grid gap-6">
      {/* Key Metrics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Key Performance Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">$225</div>
              <div className="text-sm text-muted-foreground">Current CPA</div>
              <div className="text-xs text-green-600 mt-1">↓ 18% potential</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">$156K</div>
              <div className="text-sm text-muted-foreground">Total Opportunity</div>
              <div className="text-xs text-green-600 mt-1">4-6 weeks</div>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <div className="text-2xl font-bold text-orange-600">12</div>
              <div className="text-sm text-muted-foreground">Critical Insights</div>
              <div className="text-xs text-orange-600 mt-1">4 immediate actions</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Critical Insights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Critical Insights Requiring Immediate Action
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredInsights.slice(0, 3).map((insight: any) => (
              <div 
                key={insight.id} 
                className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => setViewState(prev => ({ 
                  ...prev, 
                  activeTab: 'insights',
                  selectedInsight: insight.id 
                }))}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant={insight.impact === 'critical' ? 'destructive' : 'default'}>
                        {insight.impact}
                      </Badge>
                      <Badge variant="outline">
                        {insight.confidence}% confidence
                      </Badge>
                    </div>
                    <h4 className="font-medium mb-1">{insight.title}</h4>
                    <p className="text-sm text-muted-foreground">{insight.description}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex items-center justify-between mt-3 text-sm">
                  <span className="text-green-600">
                    Revenue Impact: ${insight.businessImpact.revenueImpact.toLocaleString()}
                  </span>
                  <span className="text-muted-foreground">
                    Time to Value: {insight.businessImpact.timeToValue}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Top Opportunities */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            High-Impact Optimization Opportunities
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredSegments.slice(0, 3).map((segment: any, index: number) => (
              <div key={index} className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{segment.dimension}</Badge>
                    <span className="font-medium">{segment.value}</span>
                  </div>
                  <Badge variant={segment.riskLevel === 'SAFE' ? 'default' : 'secondary'}>
                    {segment.riskLevel}
                  </Badge>
                </div>
                <div className="grid grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-muted-foreground">Current CPA</div>
                    <div className="font-medium">${segment.currentCpa}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Improvement</div>
                    <div className="font-medium text-green-600">
                      {Math.abs(segment.expectedCpaChange)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Volume</div>
                    <div className="font-medium">{segment.totalVolume.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Priority</div>
                    <div className="font-medium">{segment.businessPriorityScore}/100</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderVisualizationsTab = () => (
    <div className="space-y-6">
      {/* KPI Selector */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieChart className="h-5 w-5" />
            Performance Visualizations
          </CardTitle>
          <CardDescription>
            Comprehensive visualization suite for {viewState.selectedKpi.toUpperCase()} analysis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-6">
            <Select 
              value={viewState.selectedKpi} 
              onValueChange={(value) => setViewState(prev => ({ ...prev, selectedKpi: value }))}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select KPI" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cpa">Cost Per Acquisition</SelectItem>
                <SelectItem value="conversion_rate">Conversion Rate</SelectItem>
                <SelectItem value="volume">Volume</SelectItem>
                <SelectItem value="revenue">Revenue</SelectItem>
              </SelectContent>
            </Select>
            
            <Badge variant="outline">
              {analysisState.results?.visualizationResults?.totalCharts || 0} charts generated
            </Badge>
          </div>
          
          {/* Primary Performance Chart */}
          <div className="bg-white p-6 rounded-lg border">
            <h4 className="font-medium mb-4">Primary {viewState.selectedKpi.toUpperCase()} Performance</h4>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={filteredSegments.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="value" 
                  tick={{ fontSize: 10 }}
                  interval="preserveStartEnd"
                />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip 
                  formatter={(value: any, name: any) => [
                    `$${value}`, 
                    name === 'currentCpa' ? 'Current CPA' : name
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="currentCpa" fill="#60B5FF" name="Current CPA" />
                <Bar 
                  dataKey={(data: any) => data.currentCpa * (1 + data.expectedCpaChange / 100)} 
                  fill="#72BF78" 
                  name="Optimized CPA" 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          
          {/* Volume vs Performance Scatter */}
          <div className="bg-white p-6 rounded-lg border mt-6">
            <h4 className="font-medium mb-4">Volume vs Performance Analysis</h4>
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart data={filteredSegments.slice(0, 15)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="totalVolume" 
                  name="Volume"
                  tick={{ fontSize: 10 }}
                />
                <YAxis 
                  dataKey="currentCpa" 
                  name="CPA"
                  tick={{ fontSize: 10 }}
                />
                <Tooltip 
                  formatter={(value: any, name: any) => [
                    name === 'totalVolume' ? value.toLocaleString() : `$${value}`,
                    name === 'totalVolume' ? 'Volume' : 'CPA'
                  ]}
                />
                <Scatter dataKey="currentCpa" fill="#FF9149" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderInsightsTab = () => (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Insight Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Impact Level</label>
              <Select 
                value={filterState.impactLevel.join(',')}
                onValueChange={(value) => setFilterState(prev => ({ 
                  ...prev, 
                  impactLevel: value.split(',') 
                }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select impact" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical,high">Critical & High</SelectItem>
                  <SelectItem value="critical,high,medium">All Levels</SelectItem>
                  <SelectItem value="critical">Critical Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm font-medium mb-2 block">
                Min Confidence: {filterState.confidenceThreshold}%
              </label>
              <input
                type="range"
                min="50"
                max="100"
                value={filterState.confidenceThreshold}
                onChange={(e) => setFilterState(prev => ({ 
                  ...prev, 
                  confidenceThreshold: parseInt(e.target.value) 
                }))}
                className="w-full"
              />
            </div>
            
            <div className="md:col-span-2">
              <label className="text-sm font-medium mb-2 block">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search insights..."
                  value={filterState.searchQuery}
                  onChange={(e) => setFilterState(prev => ({ 
                    ...prev, 
                    searchQuery: e.target.value 
                  }))}
                  className="pl-10"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Insights List */}
      <div className="space-y-4">
        {filteredInsights.map((insight: any) => (
          <Card key={insight.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant={insight.impact === 'critical' ? 'destructive' : 'default'}>
                    {insight.impact}
                  </Badge>
                  <Badge variant="outline">
                    {insight.confidence}% confidence
                  </Badge>
                  <Badge variant="secondary">
                    {insight.urgency}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm">
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <CardTitle className="text-lg">{insight.title}</CardTitle>
              <CardDescription>{insight.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Business Impact */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-green-50 rounded-lg">
                  <div>
                    <div className="text-sm text-muted-foreground">Revenue Impact</div>
                    <div className="font-medium text-green-600">
                      ${insight.businessImpact.revenueImpact.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Time to Value</div>
                    <div className="font-medium">{insight.businessImpact.timeToValue}</div>
                  </div>
                </div>
                
                {/* Recommendations */}
                {insight.recommendations && (
                  <div>
                    <h5 className="font-medium mb-2">Recommended Actions</h5>
                    <div className="space-y-2">
                      {insight.recommendations.map((rec: any, index: number) => (
                        <div key={index} className="p-3 border rounded-lg">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium">{rec.action}</span>
                            <Badge variant="outline">{rec.effort} effort</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{rec.implementation}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );

  const renderReportsTab = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Professional Reports
          </CardTitle>
          <CardDescription>
            Comprehensive analysis reports with methodology and recommendations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            {/* Executive Dashboard */}
            <div className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Executive Dashboard</h4>
                  <p className="text-sm text-muted-foreground">
                    High-level summary for leadership with key findings and recommendations
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export PDF
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Comprehensive Analysis */}
            <div className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Comprehensive Analysis Report</h4>
                  <p className="text-sm text-muted-foreground">
                    Detailed technical analysis with statistical methodology and complete findings
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export PDF
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Optimization Recommendations */}
            <div className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Optimization Recommendations</h4>
                  <p className="text-sm text-muted-foreground">
                    Actionable recommendations with implementation guidance and risk assessment
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export PDF
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Data Export */}
            <div className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Raw Data Export</h4>
                  <p className="text-sm text-muted-foreground">
                    Complete analysis data in Excel format for further analysis
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export Excel
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="h-4 w-4 mr-2" />
                    Export CSV
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Campaign Optimization Analyzer
            </h1>
            <p className="text-gray-600 mt-1">
              Comprehensive multi-dimensional analysis with automated insights and professional reporting
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Settings className="h-4 w-4 mr-2" />
              Configure
            </Button>
            <Button variant="outline" size="sm">
              <Info className="h-4 w-4 mr-2" />
              Help
            </Button>
          </div>
        </div>

        {/* Analysis Progress */}
        {renderAnalysisProgress()}

        {/* Main Content */}
        {analysisState.status === 'completed' && (
          <Tabs value={viewState.activeTab} onValueChange={(value) => 
            setViewState(prev => ({ ...prev, activeTab: value }))
          }>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview" className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="visualizations" className="flex items-center gap-2">
                <PieChart className="h-4 w-4" />
                Visualizations
              </TabsTrigger>
              <TabsTrigger value="insights" className="flex items-center gap-2">
                <Brain className="h-4 w-4" />
                Insights
              </TabsTrigger>
              <TabsTrigger value="reports" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Reports
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              {renderExecutiveSummary()}
            </TabsContent>

            <TabsContent value="visualizations">
              {renderVisualizationsTab()}
            </TabsContent>

            <TabsContent value="insights">
              {renderInsightsTab()}
            </TabsContent>

            <TabsContent value="reports">
              {renderReportsTab()}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}
