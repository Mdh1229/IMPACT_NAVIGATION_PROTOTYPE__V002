
'use client';

import { useState, useEffect, useMemo } from 'react';
import { 
  BarChart3, TrendingUp, Target, Calendar, Filter, Download, Settings, 
  AlertTriangle, CheckCircle, TrendingDown, Zap, Eye, MapPin, Clock,
  Users, DollarSign, Activity, ArrowUp, ArrowDown, RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart
} from 'recharts';
import { useToast } from '@/hooks/use-toast';

const CHART_COLORS = ['#60B5FF', '#FF9149', '#FF9898', '#FF90BB', '#FF6363', '#80D8C3', '#A19AD3', '#72BF78'];

interface CampaignDataPoint {
  [key: string]: any;
  date: string;
  revenue: number;
  volume: number;
  conversions: number;
  cpa?: number;
  conversionRate?: number;
}

interface AutoInsight {
  type: string;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  actionable: boolean;
  metrics?: any;
  dimension?: string;
  [key: string]: any;
}

interface AnalyticsDashboardState {
  campaignData: CampaignDataPoint[];
  insights: AutoInsight[];
  uploads: any[];
  selectedUpload: string | null;
  selectedKpi: string;
  selectedDimension: string;
  isLoading: boolean;
  error: string | null;
  lastRefresh: Date | null;
}

export default function IntelligentAnalyticsDashboard() {
  const { toast } = useToast();
  const [state, setState] = useState<AnalyticsDashboardState>({
    campaignData: [],
    insights: [],
    uploads: [],
    selectedUpload: null,
    selectedKpi: 'cpa',
    selectedDimension: 'state',
    isLoading: true,
    error: null,
    lastRefresh: null
  });

  // KPI definitions
  const KPI_DEFINITIONS: { [key: string]: { label: string; format: string; target: string; icon: any } } = {
    cpa: { label: 'Cost Per Acquisition', format: 'currency', target: 'decrease', icon: DollarSign },
    conversion_rate: { label: 'Conversion Rate', format: 'percentage', target: 'increase', icon: TrendingUp },
    volume: { label: 'Volume', format: 'number', target: 'increase', icon: Users },
    revenue: { label: 'Revenue', format: 'currency', target: 'maintain', icon: Activity },
    conversions: { label: 'Conversions', format: 'number', target: 'increase', icon: Target }
  };

  // Load data automatically on mount
  useEffect(() => {
    loadInitialData();
  }, []);

  // Auto-refresh insights when upload changes
  useEffect(() => {
    if (state.selectedUpload) {
      loadCampaignData(state.selectedUpload);
    }
  }, [state.selectedUpload]);

  const loadInitialData = async () => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      // Load available uploads
      const uploadsResponse = await fetch('/api/data/uploads?status=completed');
      if (!uploadsResponse.ok) throw new Error('Failed to load uploads');
      
      const uploadsData = await uploadsResponse.json();
      const uploads = uploadsData.uploads || [];
      
      // Auto-select most recent upload
      const mostRecentUpload = uploads.length > 0 ? uploads[0] : null;
      
      setState(prev => ({
        ...prev,
        uploads,
        selectedUpload: mostRecentUpload?.id || null,
        lastRefresh: new Date()
      }));

      if (mostRecentUpload) {
        await loadCampaignData(mostRecentUpload.id);
      } else {
        setState(prev => ({ ...prev, isLoading: false }));
      }

    } catch (error) {
      console.error('Failed to load initial data:', error);
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to load data',
        isLoading: false
      }));
    }
  };

  const loadCampaignData = async (uploadId: string) => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      // Load campaign data
      const [campaignResponse, insightsResponse] = await Promise.all([
        fetch(`/api/data/campaign?uploadId=${uploadId}`),
        fetch('/api/insights/auto-generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uploadId })
        })
      ]);

      if (!campaignResponse.ok) throw new Error('Failed to load campaign data');
      if (!insightsResponse.ok) throw new Error('Failed to generate insights');

      const campaignData = await campaignResponse.json();
      const insightsData = await insightsResponse.json();

      setState(prev => ({
        ...prev,
        campaignData: campaignData.data || [],
        insights: insightsData.insights || [],
        isLoading: false,
        lastRefresh: new Date()
      }));

      toast({
        title: 'Data Loaded Successfully',
        description: `Loaded ${campaignData.data?.length || 0} records with ${insightsData.insights?.length || 0} insights`
      });

    } catch (error) {
      console.error('Failed to load campaign data:', error);
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to load campaign data',
        isLoading: false
      }));
      
      toast({
        title: 'Loading Error',
        description: 'Failed to load campaign data and insights',
        variant: 'destructive'
      });
    }
  };

  // Process data for visualizations
  const processedData = useMemo(() => {
    if (!state.campaignData.length) return {
      summaryMetrics: {},
      timeSeriesData: [],
      dimensionData: [],
      performanceMatrix: []
    };

    const data = state.campaignData;
    
    // Summary metrics
    const totalRevenue = data.reduce((sum, row) => sum + (row.revenue || 0), 0);
    const totalVolume = data.reduce((sum, row) => sum + (row.volume || 0), 0);
    const totalConversions = data.reduce((sum, row) => sum + (row.conversions || 0), 0);
    
    const summaryMetrics = {
      cpa: totalConversions > 0 ? totalRevenue / totalConversions : 0,
      conversion_rate: totalVolume > 0 ? (totalConversions / totalVolume) * 100 : 0,
      volume: totalVolume,
      revenue: totalRevenue,
      conversions: totalConversions
    };

    // Time series data
    const timeGroups = new Map();
    data.forEach(row => {
      const date = new Date(row.date).toISOString().split('T')[0];
      if (!timeGroups.has(date)) {
        timeGroups.set(date, { revenue: 0, volume: 0, conversions: 0 });
      }
      const group = timeGroups.get(date);
      group.revenue += row.revenue || 0;
      group.volume += row.volume || 0;
      group.conversions += row.conversions || 0;
    });

    const timeSeriesData = Array.from(timeGroups.entries())
      .map(([date, stats]) => ({
        date: new Date(date),
        cpa: stats.conversions > 0 ? stats.revenue / stats.conversions : 0,
        conversion_rate: stats.volume > 0 ? (stats.conversions / stats.volume) * 100 : 0,
        volume: stats.volume,
        revenue: stats.revenue,
        conversions: stats.conversions
      }))
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    // Dimension performance data
    const dimensionGroups = new Map();
    data.forEach(row => {
      const dimValue = row[state.selectedDimension];
      if (dimValue != null && dimValue !== 'Unknown') {
        const key = String(dimValue);
        if (!dimensionGroups.has(key)) {
          dimensionGroups.set(key, { revenue: 0, volume: 0, conversions: 0 });
        }
        const group = dimensionGroups.get(key);
        group.revenue += row.revenue || 0;
        group.volume += row.volume || 0;
        group.conversions += row.conversions || 0;
      }
    });

    const dimensionData = Array.from(dimensionGroups.entries())
      .map(([value, stats]) => ({
        name: value,
        cpa: stats.conversions > 0 ? stats.revenue / stats.conversions : 0,
        conversion_rate: stats.volume > 0 ? (stats.conversions / stats.volume) * 100 : 0,
        volume: stats.volume,
        revenue: stats.revenue,
        conversions: stats.conversions,
        coverage: totalVolume > 0 ? (stats.volume / totalVolume) * 100 : 0
      }))
      .filter(item => item.volume > 0)
      .sort((a, b) => (b as any)[state.selectedKpi] - (a as any)[state.selectedKpi]);

    // Performance matrix for scatter plots
    const performanceMatrix = dimensionData.map(item => ({
      name: item.name,
      x: item.conversion_rate,
      y: item.cpa,
      z: item.volume,
      coverage: item.coverage
    }));

    return { summaryMetrics, timeSeriesData, dimensionData, performanceMatrix };
  }, [state.campaignData, state.selectedKpi, state.selectedDimension]);

  const formatValue = (value: number, format: string): string => {
    switch (format) {
      case 'currency': return `$${value.toFixed(2)}`;
      case 'percentage': return `${value.toFixed(2)}%`;
      default: return Math.round(value).toLocaleString();
    }
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'performance_overview': return Activity;
      case 'dimension_performance': return BarChart3;
      case 'temporal_performance': return Clock;
      case 'volume_optimization': return TrendingUp;
      case 'anomaly_detection': return AlertTriangle;
      default: return Eye;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const refreshData = () => {
    if (state.selectedUpload) {
      loadCampaignData(state.selectedUpload);
    }
  };

  const exportInsights = () => {
    const csvData = state.insights.map(insight => ({
      Type: insight.type,
      Title: insight.title,
      Description: insight.description,
      Priority: insight.priority,
      Actionable: insight.actionable,
      Dimension: insight.dimension || 'N/A'
    }));

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campaign_insights_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (state.isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-4 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (state.error) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          {state.error}
          <Button onClick={loadInitialData} variant="outline" size="sm" className="ml-4">
            Try Again
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (!state.campaignData.length) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No Campaign Data Available</h3>
          <p className="text-muted-foreground mb-4">
            Upload campaign data to start generating analytics and insights
          </p>
          <Button onClick={loadInitialData}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Intelligent Analytics Dashboard
              </CardTitle>
              <CardDescription>
                Auto-generated insights and comprehensive data analysis
                {state.lastRefresh && (
                  <span className="ml-2 text-xs">
                    Last updated: {state.lastRefresh.toLocaleTimeString()}
                  </span>
                )}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={refreshData} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button onClick={exportInsights} variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium">Data Source</label>
              <Select 
                value={state.selectedUpload || ''} 
                onValueChange={(value) => setState(prev => ({ ...prev, selectedUpload: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select upload" />
                </SelectTrigger>
                <SelectContent>
                  {state.uploads.map((upload) => (
                    <SelectItem key={upload.id} value={upload.id}>
                      {upload.partnerName} - {upload.filename}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Primary KPI</label>
              <Select 
                value={state.selectedKpi} 
                onValueChange={(value) => setState(prev => ({ ...prev, selectedKpi: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(KPI_DEFINITIONS).map(([key, def]) => (
                    <SelectItem key={key} value={key}>
                      {def.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Analysis Dimension</label>
              <Select 
                value={state.selectedDimension} 
                onValueChange={(value) => setState(prev => ({ ...prev, selectedDimension: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="state">Geographic (State)</SelectItem>
                  <SelectItem value="hour">Hour of Day</SelectItem>
                  <SelectItem value="weekday">Day of Week</SelectItem>
                  <SelectItem value="channel">Channel</SelectItem>
                  <SelectItem value="marketingAngle">Marketing Angle</SelectItem>
                  <SelectItem value="deviceType">Device Type</SelectItem>
                  <SelectItem value="age">Age Group</SelectItem>
                  <SelectItem value="coverageType">Coverage Type</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {Object.entries(KPI_DEFINITIONS).map(([key, def]) => {
          const IconComponent = def.icon;
          const value = (processedData.summaryMetrics as any)[key] || 0;
          const isSelected = state.selectedKpi === key;
          
          return (
            <Card 
              key={key} 
              className={`cursor-pointer transition-all hover:shadow-md ${
                isSelected ? 'ring-2 ring-primary shadow-md' : ''
              }`}
              onClick={() => setState(prev => ({ ...prev, selectedKpi: key }))}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <IconComponent className="h-5 w-5 text-muted-foreground" />
                  {isSelected && <Badge variant="default">Active</Badge>}
                </div>
                <div className="text-2xl font-bold text-primary animate-count-up">
                  {formatValue(value, def.format)}
                </div>
                <div className="text-sm text-muted-foreground">{def.label}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Auto-Generated Insights */}
      {state.insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Key Insights ({state.insights.length})
            </CardTitle>
            <CardDescription>
              Automatically detected patterns and optimization opportunities
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {state.insights.slice(0, 6).map((insight, index) => {
                const IconComponent = getInsightIcon(insight.type);
                
                return (
                  <div 
                    key={index}
                    className={`p-4 border rounded-lg ${getPriorityColor(insight.priority)}`}
                  >
                    <div className="flex items-start gap-3">
                      <IconComponent className="h-5 w-5 mt-0.5" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium">{insight.title}</h4>
                          <Badge variant="outline" className="text-xs">
                            {insight.priority}
                          </Badge>
                          {insight.actionable && (
                            <Badge variant="default" className="text-xs">
                              Actionable
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm opacity-90">{insight.description}</p>
                        
                        {/* Specific insight details */}
                        {insight.type === 'performance_overview' && insight.metrics && (
                          <div className="mt-2 text-xs">
                            CPA vs Target: {insight.metrics.cpaVsTarget}%
                          </div>
                        )}
                        
                        {insight.type === 'dimension_performance' && insight.topPerformers && (
                          <div className="mt-2 text-xs">
                            Top: {insight.topPerformers.slice(0, 2).map((p: any) => 
                              `${p.value} ($${p.cpa.toFixed(2)})`
                            ).join(', ')}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Analytics Visualization Tabs */}
      <Tabs defaultValue="trends" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="trends">Time Trends</TabsTrigger>
          <TabsTrigger value="dimensions">Dimension Analysis</TabsTrigger>
          <TabsTrigger value="performance">Performance Matrix</TabsTrigger>
          <TabsTrigger value="distribution">Data Distribution</TabsTrigger>
          <TabsTrigger value="insights">Detailed Insights</TabsTrigger>
        </TabsList>

        {/* Time Trends Tab */}
        <TabsContent value="trends">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  {(KPI_DEFINITIONS[state.selectedKpi] || KPI_DEFINITIONS.cpa).label} Over Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart 
                      data={processedData.timeSeriesData}
                      margin={{ top: 20, right: 30, left: 20, bottom: 40 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(date) => new Date(date).toLocaleDateString()}
                        tick={{ fontSize: 10 }}
                        angle={-45}
                        textAnchor="end"
                        height={40}
                        interval="preserveStartEnd"
                      />
                      <YAxis 
                        tick={{ fontSize: 10 }}
                        tickFormatter={(value) => formatValue(value, (KPI_DEFINITIONS[state.selectedKpi] || KPI_DEFINITIONS.cpa).format)}
                      />
                      <Tooltip 
                        labelFormatter={(date) => new Date(date).toLocaleDateString()}
                        formatter={(value: number) => [
                          formatValue(value, (KPI_DEFINITIONS[state.selectedKpi] || KPI_DEFINITIONS.cpa).format),
                          (KPI_DEFINITIONS[state.selectedKpi] || KPI_DEFINITIONS.cpa).label
                        ]}
                        contentStyle={{ fontSize: 11 }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey={state.selectedKpi} 
                        stroke={CHART_COLORS[0]}
                        fill={CHART_COLORS[0]}
                        fillOpacity={0.3}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Volume & Conversions Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart 
                      data={processedData.timeSeriesData}
                      margin={{ top: 20, right: 30, left: 20, bottom: 40 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(date) => new Date(date).toLocaleDateString()}
                        tick={{ fontSize: 10 }}
                        angle={-45}
                        textAnchor="end"
                        height={40}
                        interval="preserveStartEnd"
                      />
                      <YAxis 
                        tick={{ fontSize: 10 }}
                      />
                      <Tooltip 
                        labelFormatter={(date) => new Date(date).toLocaleDateString()}
                        contentStyle={{ fontSize: 11 }}
                      />
                      <Legend 
                        verticalAlign="top"
                        wrapperStyle={{ fontSize: 11 }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="volume" 
                        stroke={CHART_COLORS[1]}
                        strokeWidth={2}
                        name="Volume"
                        dot={{ fill: CHART_COLORS[1], strokeWidth: 2, r: 3 }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="conversions" 
                        stroke={CHART_COLORS[2]}
                        strokeWidth={2}
                        name="Conversions"
                        dot={{ fill: CHART_COLORS[2], strokeWidth: 2, r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Dimension Analysis Tab */}
        <TabsContent value="dimensions">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Top Performers by {state.selectedDimension}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart 
                      data={processedData.dimensionData.slice(0, 10)}
                      margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                      <XAxis 
                        dataKey="name" 
                        tick={{ fontSize: 10 }}
                        angle={-45}
                        textAnchor="end"
                        height={60}
                        interval={0}
                      />
                      <YAxis 
                        tick={{ fontSize: 10 }}
                        tickFormatter={(value) => formatValue(value, (KPI_DEFINITIONS[state.selectedKpi] || KPI_DEFINITIONS.cpa).format)}
                      />
                      <Tooltip 
                        formatter={(value: number) => [
                          formatValue(value, (KPI_DEFINITIONS[state.selectedKpi] || KPI_DEFINITIONS.cpa).format),
                          (KPI_DEFINITIONS[state.selectedKpi] || KPI_DEFINITIONS.cpa).label
                        ]}
                        contentStyle={{ fontSize: 11 }}
                      />
                      <Bar 
                        dataKey={state.selectedKpi} 
                        fill={CHART_COLORS[0]}
                        radius={[2, 2, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Coverage Distribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={processedData.dimensionData.slice(0, 8)}
                        dataKey="coverage"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                      >
                        {processedData.dimensionData.slice(0, 8).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => [`${value.toFixed(1)}%`, 'Coverage']}
                        contentStyle={{ fontSize: 11 }}
                      />
                      <Legend 
                        verticalAlign="top"
                        wrapperStyle={{ fontSize: 11 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Performance Matrix Tab */}
        <TabsContent value="performance">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Performance Matrix: Conversion Rate vs CPA
              </CardTitle>
              <CardDescription>
                Bubble size represents volume. Ideal segments are in the top-left (high conversion rate, low CPA)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart
                    data={processedData.performanceMatrix}
                    margin={{ top: 20, right: 20, bottom: 40, left: 40 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                    <XAxis 
                      type="number" 
                      dataKey="x" 
                      name="Conversion Rate"
                      tick={{ fontSize: 10 }}
                      label={{ 
                        value: 'Conversion Rate (%)', 
                        position: 'insideBottom', 
                        offset: -15, 
                        style: { textAnchor: 'middle', fontSize: 11 }
                      }}
                    />
                    <YAxis 
                      type="number" 
                      dataKey="y" 
                      name="CPA"
                      tick={{ fontSize: 10 }}
                      label={{ 
                        value: 'CPA ($)', 
                        angle: -90, 
                        position: 'insideLeft', 
                        style: { textAnchor: 'middle', fontSize: 11 }
                      }}
                    />
                    <Tooltip 
                      cursor={{ strokeDasharray: '3 3' }}
                      formatter={(value, name) => [
                        name === 'y' ? `$${Number(value).toFixed(2)}` : `${Number(value).toFixed(2)}%`,
                        name === 'y' ? 'CPA' : 'Conversion Rate'
                      ]}
                      labelFormatter={(name) => `${state.selectedDimension}: ${name}`}
                      contentStyle={{ fontSize: 11 }}
                    />
                    <Scatter 
                      dataKey="y" 
                      fill={CHART_COLORS[0]}
                      fillOpacity={0.6}
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data Distribution Tab */}
        <TabsContent value="distribution">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance Distribution</CardTitle>
                <CardDescription>
                  Distribution of {(KPI_DEFINITIONS[state.selectedKpi] || KPI_DEFINITIONS.cpa).label} across all segments
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart 
                      data={processedData.dimensionData.slice(0, 15)}
                      margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                      <XAxis 
                        dataKey="name" 
                        tick={{ fontSize: 9 }}
                        angle={-45}
                        textAnchor="end"
                        height={60}
                        interval={0}
                      />
                      <YAxis 
                        tick={{ fontSize: 10 }}
                      />
                      <Tooltip contentStyle={{ fontSize: 11 }} />
                      <Bar dataKey="volume" fill={CHART_COLORS[1]} name="Volume" />
                      <Bar dataKey="conversions" fill={CHART_COLORS[2]} name="Conversions" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Multi-KPI Comparison</CardTitle>
                <CardDescription>
                  Top 5 segments across key performance indicators
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart 
                      data={processedData.dimensionData.slice(0, 5)}
                      margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                      <XAxis 
                        dataKey="name" 
                        tick={{ fontSize: 10 }}
                        angle={-45}
                        textAnchor="end"
                        height={60}
                        interval={0}
                      />
                      <YAxis 
                        tick={{ fontSize: 10 }}
                      />
                      <Tooltip contentStyle={{ fontSize: 11 }} />
                      <Legend 
                        verticalAlign="top"
                        wrapperStyle={{ fontSize: 11 }}
                      />
                      <Bar dataKey="conversions" fill={CHART_COLORS[0]} name="Conversions" />
                      <Bar dataKey="volume" fill={CHART_COLORS[1]} name="Volume" />
                      <Bar dataKey="coverage" fill={CHART_COLORS[2]} name="Coverage %" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Detailed Insights Tab */}
        <TabsContent value="insights">
          <div className="space-y-4">
            {state.insights.map((insight, index) => {
              const IconComponent = getInsightIcon(insight.type);
              
              return (
                <Card key={index}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <IconComponent className="h-5 w-5" />
                      {insight.title}
                      <Badge variant={insight.priority === 'high' ? 'destructive' : insight.priority === 'medium' ? 'default' : 'secondary'}>
                        {insight.priority}
                      </Badge>
                      {insight.actionable && (
                        <Badge variant="outline">Actionable</Badge>
                      )}
                    </CardTitle>
                    <CardDescription>{insight.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {/* Render specific insight details based on type */}
                    {insight.type === 'performance_overview' && insight.metrics && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center p-3 bg-muted rounded">
                          <div className="text-lg font-bold">${insight.metrics.avgCpa.toFixed(2)}</div>
                          <div className="text-sm text-muted-foreground">Current CPA</div>
                        </div>
                        <div className="text-center p-3 bg-muted rounded">
                          <div className="text-lg font-bold">${insight.metrics.targetCpa}</div>
                          <div className="text-sm text-muted-foreground">Target CPA</div>
                        </div>
                        <div className="text-center p-3 bg-muted rounded">
                          <div className="text-lg font-bold">{insight.metrics.totalConversions}</div>
                          <div className="text-sm text-muted-foreground">Conversions</div>
                        </div>
                        <div className="text-center p-3 bg-muted rounded">
                          <div className={`text-lg font-bold ${Number(insight.metrics.cpaVsTarget) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {insight.metrics.cpaVsTarget}%
                          </div>
                          <div className="text-sm text-muted-foreground">vs Target</div>
                        </div>
                      </div>
                    )}

                    {insight.type === 'dimension_performance' && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {insight.topPerformers && (
                          <div>
                            <h4 className="font-medium text-green-600 mb-2">Top Performers</h4>
                            <div className="space-y-2">
                              {insight.topPerformers.slice(0, 3).map((performer: any, i: number) => (
                                <div key={i} className="flex justify-between p-2 bg-green-50 rounded">
                                  <span className="font-medium">{performer.value}</span>
                                  <span>${performer.cpa.toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {insight.worstPerformers && (
                          <div>
                            <h4 className="font-medium text-red-600 mb-2">Need Optimization</h4>
                            <div className="space-y-2">
                              {insight.worstPerformers.slice(0, 3).map((performer: any, i: number) => (
                                <div key={i} className="flex justify-between p-2 bg-red-50 rounded">
                                  <span className="font-medium">{performer.value}</span>
                                  <span>${performer.cpa.toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {insight.type === 'temporal_performance' && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {insight.bestHours && (
                          <div>
                            <h4 className="font-medium text-green-600 mb-2">Best Hours</h4>
                            <div className="space-y-2">
                              {insight.bestHours.map((hour: any, i: number) => (
                                <div key={i} className="flex justify-between p-2 bg-green-50 rounded">
                                  <span className="font-medium">{hour.hour}:00</span>
                                  <span>${hour.cpa.toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {insight.worstHours && (
                          <div>
                            <h4 className="font-medium text-red-600 mb-2">Worst Hours</h4>
                            <div className="space-y-2">
                              {insight.worstHours.map((hour: any, i: number) => (
                                <div key={i} className="flex justify-between p-2 bg-red-50 rounded">
                                  <span className="font-medium">{hour.hour}:00</span>
                                  <span>${hour.cpa.toFixed(2)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
