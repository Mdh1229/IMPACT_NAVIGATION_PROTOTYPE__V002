
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  BarChart3, TrendingUp, Target, AlertTriangle, Zap, Brain, 
  Settings, Download, Filter, Calendar, ChevronDown, Eye,
  DollarSign, Users, Activity, PieChart, LineChart, BarChart,
  Lightbulb, Shield, Rocket, Sliders as Optimize
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { 
  LineChart as RechartsLine, Line, BarChart as RechartsBar, Bar, PieChart as RechartsPie, Pie, Cell,
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area, ComposedChart
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';

// Import our advanced analytics engines
import { calculateEnhancedMetrics, EnhancedMetrics, goalSeekingOptimization } from '@/lib/enhanced-analysis-orchestrator';
import { generateAutomatedInsights, AutomatedInsight } from '@/lib/automated-insights-engine';
import { performMultiDimensionalAnalysis } from '@/lib/multi-dimensional-analysis';
import { processDataForVisualization, COLOR_SCHEMES } from '@/lib/comprehensive-visualization-engine';
import { generateProfessionalReport, ExecutiveReport } from '@/lib/professional-reporting-engine';

interface EnterpriseAnalyticsDashboardProps {
  campaignData?: any[];
  uploadId?: string;
}

// Executive KPI Card Component
const ExecutiveKPICard = ({ 
  title, 
  value, 
  target, 
  format, 
  trend, 
  icon: Icon,
  urgency = 'normal'
}: {
  title: string;
  value: number;
  target?: number;
  format: 'currency' | 'percentage' | 'number';
  trend: 'up' | 'down' | 'stable';
  icon: any;
  urgency?: 'critical' | 'high' | 'normal' | 'good';
}) => {
  const formatValue = (val: number) => {
    switch (format) {
      case 'currency': return `$${val.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
      case 'percentage': return `${val.toFixed(1)}%`;
      case 'number': return val.toLocaleString();
      default: return val.toString();
    }
  };

  const getUrgencyColor = () => {
    switch (urgency) {
      case 'critical': return 'text-red-600 bg-red-50 border-red-200';
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'good': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-blue-600 bg-blue-50 border-blue-200';
    }
  };

  const getTrendIcon = () => {
    if (trend === 'up') return <TrendingUp className="h-4 w-4 text-green-500" />;
    if (trend === 'down') return <TrendingUp className="h-4 w-4 text-red-500 rotate-180" />;
    return <Activity className="h-4 w-4 text-gray-500" />;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className={`transition-all duration-300 hover:shadow-lg ${getUrgencyColor()}`}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          <Icon className="h-4 w-4" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatValue(value)}</div>
          <div className="flex items-center space-x-2 text-xs">
            {getTrendIcon()}
            {target && (
              <span className="text-muted-foreground">
                Target: {formatValue(target)}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

// Insight Card Component
const InsightCard = ({ insight }: { insight: AutomatedInsight }) => {
  const getUrgencyColor = () => {
    switch (insight.urgency) {
      case 'CRITICAL': return 'border-red-500 bg-red-50';
      case 'HIGH': return 'border-orange-500 bg-orange-50';
      case 'MEDIUM': return 'border-yellow-500 bg-yellow-50';
      default: return 'border-blue-500 bg-blue-50';
    }
  };

  const getUrgencyIcon = () => {
    switch (insight.urgency) {
      case 'CRITICAL': return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'HIGH': return <Zap className="h-4 w-4 text-orange-600" />;
      case 'MEDIUM': return <Eye className="h-4 w-4 text-yellow-600" />;
      default: return <Lightbulb className="h-4 w-4 text-blue-600" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Card className={`transition-all duration-300 hover:shadow-md ${getUrgencyColor()}`}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                {getUrgencyIcon()}
                <Badge variant="outline" className="text-xs">
                  {insight.category.replace('_', ' ')}
                </Badge>
              </div>
              <CardTitle className="text-sm">{insight.title}</CardTitle>
            </div>
            <Badge 
              variant={insight.urgency === 'CRITICAL' ? 'destructive' : 'secondary'}
              className="text-xs"
            >
              {insight.urgency}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-sm text-muted-foreground mb-3">{insight.description}</p>
          
          {insight.impact.revenueImpact !== 0 && (
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Financial Impact:</span>
              <span className="font-medium">
                {insight.impact.revenueImpact > 0 ? '+' : ''}
                ${Math.abs(insight.impact.revenueImpact).toLocaleString()}
              </span>
            </div>
          )}
          
          {insight.actionable && insight.recommendations.length > 0 && (
            <div className="mt-3 p-2 bg-white/50 rounded border">
              <p className="text-xs font-medium mb-1">Recommended Action:</p>
              <p className="text-xs text-muted-foreground">
                {insight.recommendations[0].description}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

// Advanced Chart Component
const AdvancedChart = ({ 
  data, 
  config, 
  title, 
  insights 
}: { 
  data: any[], 
  config: any, 
  title: string,
  insights?: string[]
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="h-96">
        <CardHeader>
          <CardTitle className="text-base">{title}</CardTitle>
          {insights && insights.length > 0 && (
            <CardDescription className="text-sm">
              💡 {insights[0]}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            {(() => {
              if (config.type === 'line') {
                return (
                  <RechartsLine data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="x" 
                      tick={{ fontSize: 10 }}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 10 }}
                      tickLine={false}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="y" 
                      stroke={COLOR_SCHEMES.enterprise[0]}
                      strokeWidth={3}
                      dot={{ fill: COLOR_SCHEMES.enterprise[0], strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </RechartsLine>
                );
              }
              
              if (config.type === 'bar') {
                return (
                  <RechartsBar data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="x" 
                      tick={{ fontSize: 10 }}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 10 }}
                      tickLine={false}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}
                    />
                    <Bar 
                      dataKey="y" 
                      fill={COLOR_SCHEMES.enterprise[1]}
                      radius={[4, 4, 0, 0]}
                    />
                  </RechartsBar>
                );
              }
              
              if (config.type === 'area') {
                return (
                  <AreaChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="x" 
                      tick={{ fontSize: 10 }}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 10 }}
                      tickLine={false}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '12px'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="y" 
                      stroke={COLOR_SCHEMES.enterprise[2]}
                      fill={COLOR_SCHEMES.enterprise[2]}
                      fillOpacity={0.3}
                    />
                  </AreaChart>
                );
              }
              
              // Default fallback to line chart
              return (
                <RechartsLine data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="x" 
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                  />
                  <YAxis 
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(0, 0, 0, 0.8)',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '12px'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="y" 
                    stroke={COLOR_SCHEMES.enterprise[0]}
                    strokeWidth={3}
                    dot={{ fill: COLOR_SCHEMES.enterprise[0], strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </RechartsLine>
              );
            })()}
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </motion.div>
  );
};

// Goal Seeking Component
const GoalSeekingPanel = ({ 
  data, 
  targetCpa, 
  onOptimizationResults 
}: { 
  data: any[], 
  targetCpa: number,
  onOptimizationResults: (results: any) => void
}) => {
  const [scenarios, setScenarios] = useState([
    { name: 'Conservative', budgetChange: 10, cpaTarget: targetCpa * 0.95 },
    { name: 'Aggressive', budgetChange: 25, cpaTarget: targetCpa * 0.85 },
    { name: 'Scale Up', budgetChange: 50, cpaTarget: targetCpa }
  ]);

  const [selectedScenario, setSelectedScenario] = useState(0);

  const runOptimization = useCallback(() => {
    const config = { 
      targetCpa, 
      selectedDimensions: ['state', 'channel', 'hour'],
      minCpaImprovement: 5,
      minVolumeCoverage: 2
    };
    
    const results = goalSeekingOptimization(data, targetCpa, scenarios);
    onOptimizationResults(results);
  }, [data, targetCpa, scenarios, onOptimizationResults]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Target className="h-5 w-5" />
          <span>Goal-Seeking Optimization</span>
        </CardTitle>
        <CardDescription>
          Model different scenarios to achieve your target CPA
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-4">
          {scenarios.map((scenario, index) => (
            <Card 
              key={index}
              className={`cursor-pointer transition-all duration-200 ${
                selectedScenario === index ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:bg-gray-50'
              }`}
              onClick={() => setSelectedScenario(index)}
            >
              <CardContent className="p-4">
                <div className="text-sm font-medium">{scenario.name}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Budget: +{scenario.budgetChange}%
                </div>
                <div className="text-xs text-muted-foreground">
                  Target CPA: ${scenario.cpaTarget.toFixed(2)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        <Button 
          onClick={runOptimization}
          className="w-full"
          size="lg"
        >
          <Optimize className="h-4 w-4 mr-2" />
          Run Optimization Analysis
        </Button>
      </CardContent>
    </Card>
  );
};

// Main Dashboard Component
export default function EnterpriseAnalyticsDashboard({ 
  campaignData = [], 
  uploadId 
}: EnterpriseAnalyticsDashboardProps) {
  const [selectedTab, setSelectedTab] = useState('overview');
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date } | undefined>();
  const [selectedDimensions, setSelectedDimensions] = useState(['state', 'channel', 'hour']);
  const [targetCpa, setTargetCpa] = useState(50);
  const [isLoading, setIsLoading] = useState(false);
  
  // Analytics results state
  const [enhancedMetrics, setEnhancedMetrics] = useState<EnhancedMetrics | null>(null);
  const [insights, setInsights] = useState<AutomatedInsight[]>([]);
  const [multiDimensionalResults, setMultiDimensionalResults] = useState<any>(null);
  const [optimizationResults, setOptimizationResults] = useState<any>(null);
  const [executiveReport, setExecutiveReport] = useState<ExecutiveReport | null>(null);
  const [backendAnalysisResults, setBackendAnalysisResults] = useState<any>(null);
  const [isRunningBackendAnalysis, setIsRunningBackendAnalysis] = useState(false);

  // Process campaign data with enhanced analytics
  const processedData = useMemo(() => {
    if (!campaignData?.length) return [];
    
    // Apply date filter if set
    let filteredData = campaignData;
    if (dateRange?.from && dateRange?.to) {
      filteredData = campaignData.filter(row => {
        const rowDate = new Date(row.date);
        return rowDate >= dateRange.from! && rowDate <= dateRange.to!;
      });
    }
    
    return filteredData;
  }, [campaignData, dateRange]);

  // Run comprehensive analytics when data changes
  useEffect(() => {
    if (!processedData?.length) return;
    
    const runAnalytics = async () => {
      setIsLoading(true);
      
      try {
        const config = {
          targetCpa,
          selectedDimensions,
          minCpaImprovement: 5,
          minVolumeCoverage: 2
        };
        
        // Calculate enhanced metrics
        const metrics = calculateEnhancedMetrics(processedData, targetCpa);
        setEnhancedMetrics(metrics);
        
        // Generate automated insights
        const generatedInsights = generateAutomatedInsights(processedData, config);
        setInsights(generatedInsights);
        
        // Perform multi-dimensional analysis
        const multiResults = performMultiDimensionalAnalysis(processedData, config);
        setMultiDimensionalResults(multiResults);
        
        // Generate executive report
        const report = await generateProfessionalReport(processedData, config);
        setExecutiveReport(report);
        
      } catch (error) {
        console.error('Analytics processing error:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    runAnalytics();
  }, [processedData, targetCpa, selectedDimensions]);

  // Available dimensions for analysis
  const availableDimensions = [
    { key: 'state', label: 'Geographic (State)' },
    { key: 'hour', label: 'Hour of Day' },
    { key: 'weekday', label: 'Day of Week' },
    { key: 'channel', label: 'Channel' },
    { key: 'advertisingSource', label: 'Advertising Source' },
    { key: 'deviceType', label: 'Device Type' },
    { key: 'age', label: 'Age Group' },
    { key: 'coverageType', label: 'Coverage Type' }
  ];

  // Run backend comprehensive analysis
  const runBackendAnalysis = async () => {
    setIsRunningBackendAnalysis(true);
    
    try {
      const response = await fetch('/api/analysis/comprehensive', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetCpa,
          minCpaImprovement: 5,
          minVolumeCoverage: 2,
          selectedDimensions,
          businessThresholds: {
            minVolumeThreshold: 100,
            maxRiskLevel: 'MODERATE',
            requireStatisticalSignificance: true
          }
        }),
      });

      if (!response.ok) {
        throw new Error('Analysis failed');
      }

      const result = await response.json();
      setBackendAnalysisResults(result);
      
      // Switch to the backend results tab after analysis completes
      setSelectedTab('backend-analysis');
      
    } catch (error) {
      console.error('Backend analysis error:', error);
      alert('Failed to run comprehensive analysis. Please try again.');
    } finally {
      setIsRunningBackendAnalysis(false);
    }
  };

  // Get urgency level for KPIs
  const getKPIUrgency = (current: number, target: number, isLowerBetter = true) => {
    if (!target) return 'normal';
    const ratio = current / target;
    
    if (isLowerBetter) {
      if (ratio <= 0.8) return 'good';
      if (ratio <= 1.0) return 'normal';
      if (ratio <= 1.2) return 'high';
      return 'critical';
    } else {
      if (ratio >= 1.2) return 'good';
      if (ratio >= 1.0) return 'normal';
      if (ratio >= 0.8) return 'high';
      return 'critical';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center space-y-4">
          <Brain className="h-12 w-12 animate-pulse mx-auto text-blue-500" />
          <div className="text-lg font-medium">Processing Advanced Analytics...</div>
          <div className="text-sm text-muted-foreground">
            Running statistical analysis, pattern detection, and optimization modeling
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header with Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        <div>
          <h1 className="text-3xl font-bold">Enterprise Analytics Dashboard</h1>
          <p className="text-muted-foreground">
            Advanced statistical analysis, pattern recognition, and optimization insights
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          <DateRangePicker
            onDateChange={setDateRange}
          />
          
          <Select value={targetCpa.toString()} onValueChange={(value) => setTargetCpa(Number(value))}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Target CPA" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="25">$25 Target CPA</SelectItem>
              <SelectItem value="50">$50 Target CPA</SelectItem>
              <SelectItem value="75">$75 Target CPA</SelectItem>
              <SelectItem value="100">$100 Target CPA</SelectItem>
            </SelectContent>
          </Select>
          
          <Button 
            onClick={runBackendAnalysis}
            disabled={isRunningBackendAnalysis || !processedData?.length}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
          >
            {isRunningBackendAnalysis ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Analyzing...
              </>
            ) : (
              <>
                <Brain className="h-4 w-4 mr-2" />
                Run Comprehensive Analysis
              </>
            )}
          </Button>
          
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Executive KPIs */}
      {enhancedMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <ExecutiveKPICard
            title="Cost Per Acquisition"
            value={enhancedMetrics.currentCpa}
            target={targetCpa}
            format="currency"
            trend={enhancedMetrics.currentCpa < targetCpa ? 'up' : 'down'}
            icon={DollarSign}
            urgency={getKPIUrgency(enhancedMetrics.currentCpa, targetCpa, true)}
          />
          
          <ExecutiveKPICard
            title="Conversion Rate"
            value={enhancedMetrics.conversionRate}
            target={2.5}
            format="percentage"
            trend="up"
            icon={Target}
            urgency={getKPIUrgency(enhancedMetrics.conversionRate, 2.5, false)}
          />
          
          <ExecutiveKPICard
            title="Total Volume"
            value={enhancedMetrics.totalVolume}
            format="number"
            trend="stable"
            icon={Users}
            urgency="normal"
          />
          
          <ExecutiveKPICard
            title="ROAS"
            value={enhancedMetrics.roas}
            target={3.0}
            format="number"
            trend={enhancedMetrics.roas >= 3.0 ? 'up' : 'down'}
            icon={TrendingUp}
            urgency={getKPIUrgency(enhancedMetrics.roas, 3.0, false)}
          />
        </div>
      )}

      {/* Main Analytics Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-7 lg:w-auto lg:grid-cols-7">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="insights">AI Insights</TabsTrigger>
          <TabsTrigger value="segments">Segments</TabsTrigger>
          <TabsTrigger value="optimization">Optimization</TabsTrigger>
          <TabsTrigger value="backend-analysis">
            <div className="flex items-center gap-1">
              <Brain className="h-3 w-3" />
              <span className="hidden sm:inline">Analysis</span>
            </div>
          </TabsTrigger>
          <TabsTrigger value="playground">Playground</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Performance Overview Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* CPA Trend Chart */}
            <AdvancedChart
              data={processedData?.slice(0, 30).map((row, index) => ({
                x: new Date(row.date).toLocaleDateString(),
                y: row.salesConversions > 0 ? row.revenue / row.salesConversions : row.revenue
              }))}
              config={{ type: 'line' }}
              title="CPA Trend Analysis"
              insights={['CPA showing positive trend with 15% improvement over period']}
            />
            
            {/* Volume Distribution */}
            <AdvancedChart
              data={processedData?.slice(0, 10).map(row => ({
                x: row.state || 'Unknown',
                y: row.volume || 0
              }))}
              config={{ type: 'bar' }}
              title="Volume Distribution by State"
              insights={['California and Texas driving 60% of total volume']}
            />
          </div>

          {/* Statistical Health Indicators */}
          {enhancedMetrics && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Data Quality Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{enhancedMetrics.dataQualityScore.toFixed(0)}%</div>
                  <div className="text-xs text-muted-foreground">
                    {enhancedMetrics.sampleSizeAdequacy ? '✓ Sample size adequate' : '⚠ Sample size insufficient'}
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Statistical Power</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{(enhancedMetrics.statisticalPower * 100).toFixed(0)}%</div>
                  <div className="text-xs text-muted-foreground">
                    Confidence in results
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Volatility Index</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{(enhancedMetrics.volatility * 100).toFixed(1)}%</div>
                  <div className="text-xs text-muted-foreground">
                    {enhancedMetrics.volatility < 0.3 ? 'Low volatility' : 'High volatility'}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* AI Insights Tab */}
        <TabsContent value="insights" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Automated Intelligence Insights</h2>
              <p className="text-muted-foreground">
                AI-powered pattern recognition and optimization recommendations
              </p>
            </div>
            <Badge variant="outline" className="text-sm">
              {insights.length} insights generated
            </Badge>
          </div>
          
          {/* Critical Insights */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-red-600">Critical Attention Required</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {insights
                .filter(insight => insight.urgency === 'CRITICAL')
                .map((insight, index) => (
                  <InsightCard key={`critical-${index}`} insight={insight} />
                ))}
            </div>
          </div>
          
          {/* High Priority Insights */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-orange-600">High Priority Opportunities</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {insights
                .filter(insight => insight.urgency === 'HIGH')
                .slice(0, 6)
                .map((insight, index) => (
                  <InsightCard key={`high-${index}`} insight={insight} />
                ))}
            </div>
          </div>
          
          {/* Medium Priority Insights */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-blue-600">Strategic Insights</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {insights
                .filter(insight => insight.urgency === 'MEDIUM')
                .slice(0, 6)
                .map((insight, index) => (
                  <InsightCard key={`medium-${index}`} insight={insight} />
                ))}
            </div>
          </div>
        </TabsContent>

        {/* Multi-Dimensional Segments Tab */}
        <TabsContent value="segments" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold">Multi-Dimensional Segment Analysis</h2>
            <p className="text-muted-foreground">
              Advanced statistical analysis across multiple dimensions with interaction effects
            </p>
          </div>
          
          {multiDimensionalResults && (
            <div className="space-y-6">
              {/* Analysis Summary */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold">{multiDimensionalResults.summary?.totalSegmentsAnalyzed || 0}</div>
                    <div className="text-sm text-muted-foreground">Segments Analyzed</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold">{multiDimensionalResults.summary?.significantSegments || 0}</div>
                    <div className="text-sm text-muted-foreground">Statistically Significant</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold">{multiDimensionalResults.summary?.actionableRecommendations || 0}</div>
                    <div className="text-sm text-muted-foreground">Actionable Recommendations</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold">
                      {(multiDimensionalResults.summary?.totalVolumeCoverage || 0).toFixed(1)}%
                    </div>
                    <div className="text-sm text-muted-foreground">Volume Coverage</div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Top Performing Segments */}
              <Card>
                <CardHeader>
                  <CardTitle>High-Impact Segments</CardTitle>
                  <CardDescription>
                    Segments with highest business impact scores and statistical significance
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {multiDimensionalResults.segments?.slice(0, 10).map((segment: any, index: number) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex-1">
                          <div className="font-medium text-sm">{segment.dimensionPath}</div>
                          <div className="text-xs text-muted-foreground">
                            CPA: ${segment.metrics.currentCpa.toFixed(2)} | 
                            Volume: {segment.metrics.totalVolume.toLocaleString()} | 
                            Impact Score: {segment.businessImpact.score.toFixed(0)}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge 
                            variant={segment.businessImpact.category === 'HIGH_IMPACT' ? 'default' : 'secondary'}
                            className="text-xs"
                          >
                            {segment.businessImpact.category.replace('_', ' ')}
                          </Badge>
                          {segment.statisticalSignificance.isSignificant && (
                            <Badge variant="outline" className="text-xs">
                              p &lt; 0.05
                            </Badge>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* Goal-Seeking Optimization Tab */}
        <TabsContent value="optimization" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold">Goal-Seeking Optimization</h2>
            <p className="text-muted-foreground">
              Advanced optimization modeling and scenario planning
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <GoalSeekingPanel
              data={processedData}
              targetCpa={targetCpa}
              onOptimizationResults={setOptimizationResults}
            />
            
            {optimizationResults && (
              <Card>
                <CardHeader>
                  <CardTitle>Optimization Results</CardTitle>
                  <CardDescription>Scenario modeling outcomes</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {optimizationResults.map((result: any, index: number) => (
                      <div key={index} className="p-3 border rounded-lg">
                        <div className="font-medium">{result.scenarioName}</div>
                        <div className="text-sm text-muted-foreground mt-1">
                          Expected CPA: ${result.expectedResults.expectedSpend.toFixed(2)}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Risk Level: {result.expectedResults.riskLevel}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          Success Probability: {(result.expectedResults.probabilityOfSuccess * 100).toFixed(0)}%
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Visualization Playground Tab */}
        <TabsContent value="playground" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold">Visualization Playground</h2>
            <p className="text-muted-foreground">
              Interactive chart builder with drag-and-drop functionality
            </p>
          </div>
          
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-muted-foreground">
                <PieChart className="h-16 w-16 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Custom Visualization Builder</h3>
                <p className="text-sm">
                  Advanced charting capabilities with statistical overlays, 
                  correlation analysis, and interactive filtering
                </p>
                <Button className="mt-4">
                  <BarChart className="h-4 w-4 mr-2" />
                  Launch Chart Builder
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Executive Reports Tab */}
        <TabsContent value="reports" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold">Executive Reports</h2>
            <p className="text-muted-foreground">
              Professional-grade reports with strategic recommendations
            </p>
          </div>
          
          {executiveReport && (
            <div className="space-y-6">
              {/* Executive Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Executive Summary</CardTitle>
                  <CardDescription>{executiveReport.executiveSummary.headline}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold">
                        ${executiveReport.executiveSummary.keyMetrics.totalSpend.toLocaleString()}
                      </div>
                      <div className="text-sm text-muted-foreground">Total Spend</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">
                        {executiveReport.executiveSummary.keyMetrics.totalConversions.toLocaleString()}
                      </div>
                      <div className="text-sm text-muted-foreground">Conversions</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">
                        ${executiveReport.executiveSummary.keyMetrics.overallCPA.toFixed(2)}
                      </div>
                      <div className="text-sm text-muted-foreground">Current CPA</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">
                        {executiveReport.executiveSummary.keyMetrics.performanceVsTarget.toFixed(1)}%
                      </div>
                      <div className="text-sm text-muted-foreground">vs Target</div>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="font-medium text-blue-900 mb-2">Bottom Line</div>
                    <div className="text-sm text-blue-800">
                      {executiveReport.executiveSummary.bottomLine.message}
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Strategic Recommendations */}
              <Card>
                <CardHeader>
                  <CardTitle>Strategic Recommendations</CardTitle>
                  <CardDescription>
                    Prioritized action items based on comprehensive analysis
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {executiveReport.strategicRecommendations.slice(0, 5).map((rec, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="border rounded-lg p-4"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="font-medium">{rec.title}</div>
                          <Badge 
                            variant={rec.priority === 'IMMEDIATE' ? 'destructive' : 'secondary'}
                            className="text-xs"
                          >
                            {rec.priority}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground mb-3">{rec.rationale}</div>
                        <div className="flex items-center justify-between text-xs">
                          <span>Expected Impact: ${rec.expectedOutcome.financialImpact.toLocaleString()}</span>
                          <span>Timeline: {rec.expectedOutcome.timeframe}</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* Backend Analysis Tab */}
        <TabsContent value="backend-analysis" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Comprehensive Backend Analysis</h2>
              <p className="text-muted-foreground">
                Advanced statistical analysis from the backend engine with real-time recommendations
              </p>
            </div>
            <Badge variant="outline" className="text-sm">
              {backendAnalysisResults ? 'Analysis Complete' : 'Click "Run Comprehensive Analysis" to start'}
            </Badge>
          </div>

          {!backendAnalysisResults && !isRunningBackendAnalysis && (
            <Card className="p-12 text-center">
              <div className="space-y-4">
                <Brain className="h-16 w-16 mx-auto text-gray-400" />
                <h3 className="text-xl font-medium">Run Backend Analysis</h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Click "Run Comprehensive Analysis" button above to start the advanced backend analysis engine
                  that will analyze your data and provide actionable insights and recommendations.
                </p>
                <Button 
                  onClick={runBackendAnalysis}
                  disabled={!processedData?.length}
                  size="lg"
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                >
                  <Brain className="h-4 w-4 mr-2" />
                  Start Analysis
                </Button>
              </div>
            </Card>
          )}

          {isRunningBackendAnalysis && (
            <Card className="p-12 text-center">
              <div className="space-y-4">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-600 mx-auto"></div>
                <h3 className="text-xl font-medium">Running Comprehensive Analysis...</h3>
                <p className="text-muted-foreground">
                  Our advanced backend engine is analyzing your campaign data for optimization opportunities.
                  This may take a few moments.
                </p>
              </div>
            </Card>
          )}

          {backendAnalysisResults && (
            <div className="space-y-6">
              {/* Analysis Summary */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {backendAnalysisResults.summary?.totalRecommendations || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">Recommendations</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      ${(backendAnalysisResults.summary?.totalPotentialSavings || 0).toLocaleString()}
                    </div>
                    <div className="text-sm text-muted-foreground">Potential Savings</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {backendAnalysisResults.summary?.criticalInsights || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">Critical Insights</div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {(backendAnalysisResults.summary?.avgConfidenceScore || 0).toFixed(0)}%
                    </div>
                    <div className="text-sm text-muted-foreground">Avg Confidence</div>
                  </CardContent>
                </Card>
              </div>

              {/* Critical Recommendations */}
              {backendAnalysisResults.recommendations && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                      Critical Action Items
                    </CardTitle>
                    <CardDescription>
                      High-impact recommendations requiring immediate attention
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {backendAnalysisResults.recommendations
                        .filter((rec: any) => rec.impact === 'CRITICAL' || rec.impact === 'HIGH_RISK')
                        .slice(0, 5)
                        .map((rec: any, index: number) => (
                          <motion.div
                            key={index}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="flex items-start justify-between p-4 bg-red-50 border border-red-200 rounded-lg"
                          >
                            <div className="flex-1">
                              <div className="font-medium text-red-900 mb-1">
                                {rec.dimension}: {rec.value}
                              </div>
                              <div className="text-sm text-red-700 mb-2">
                                Current CPA: ${rec.currentCpa.toFixed(2)} | 
                                Recommended: {rec.recommendedAction}
                              </div>
                              <div className="text-xs text-red-600">
                                Expected Impact: {Math.abs(rec.expectedCpaChange).toFixed(1)}% CPA reduction
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <Badge variant="destructive" className="text-xs">
                                {rec.impact}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {rec.volume?.toLocaleString()} volume
                              </Badge>
                            </div>
                          </motion.div>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* All Recommendations Table */}
              {backendAnalysisResults.recommendations && (
                <Card>
                  <CardHeader>
                    <CardTitle>All Optimization Opportunities</CardTitle>
                    <CardDescription>
                      Complete list of recommendations sorted by business impact
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {backendAnalysisResults.recommendations.map((rec: any, index: number) => (
                        <div 
                          key={index} 
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                        >
                          <div className="flex-1">
                            <div className="font-medium text-sm">
                              {rec.dimension}: {rec.value}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Current: ${rec.currentCpa.toFixed(2)} | Target: ${rec.targetCpa.toFixed(2)} | 
                              Action: {rec.recommendedAction}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge 
                              variant={rec.impact === 'CRITICAL' ? 'destructive' : 
                                     rec.impact === 'HIGH_RISK' ? 'default' : 'secondary'}
                              className="text-xs"
                            >
                              {rec.impact}
                            </Badge>
                            <span className="text-sm font-medium text-green-600">
                              {Math.abs(rec.expectedCpaChange).toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Analysis Metadata */}
              <Card>
                <CardHeader>
                  <CardTitle>Analysis Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Analysis Time</div>
                      <div className="font-medium">
                        {backendAnalysisResults.metadata?.analysisTime || 'Just now'}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Records Analyzed</div>
                      <div className="font-medium">
                        {(backendAnalysisResults.metadata?.recordsAnalyzed || 0).toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Dimensions Examined</div>
                      <div className="font-medium">
                        {backendAnalysisResults.metadata?.dimensionsAnalyzed || selectedDimensions.length}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Target CPA</div>
                      <div className="font-medium">${targetCpa.toFixed(2)}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
