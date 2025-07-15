
'use client';

import { useState, useEffect, useMemo } from 'react';
import { BarChart3, TrendingUp, Target, Calendar, Filter, Download, Settings } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, ScatterChart, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { KpiType, KpiDefinition, TimeSeriesDataPoint, DimensionPerformance, ChartConfiguration } from '@/lib/types';

// KPI Definitions
const KPI_DEFINITIONS: Record<KpiType, KpiDefinition> = {
  cpa: {
    key: 'cpa',
    label: 'Cost Per Acquisition',
    format: 'currency',
    description: 'Average cost to acquire one conversion',
    targetDirection: 'decrease'
  },
  conversion_rate: {
    key: 'conversion_rate',
    label: 'Conversion Rate',
    format: 'percentage',
    description: 'Percentage of traffic that converts',
    targetDirection: 'increase'
  },
  volume: {
    key: 'volume',
    label: 'Volume',
    format: 'number',
    description: 'Total traffic volume',
    targetDirection: 'increase'
  },
  revenue: {
    key: 'revenue',
    label: 'Revenue',
    format: 'currency',
    description: 'Total advertising spend',
    targetDirection: 'maintain'
  },
  conversions: {
    key: 'conversions',
    label: 'Conversions',
    format: 'number',
    description: 'Total number of conversions',
    targetDirection: 'increase'
  },
  avg_bid: {
    key: 'avg_bid',
    label: 'Average Bid',
    format: 'currency',
    description: 'Average bid amount per traffic unit',
    targetDirection: 'maintain'
  }
};

const CHART_COLORS = ['#60B5FF', '#FF9149', '#FF9898', '#FF90BB', '#FF6363', '#80D8C3', '#A19AD3', '#72BF78'];

interface AnalyticsDashboardProps {
  campaignData?: any[];
  uploadId?: string;
}

export default function AnalyticsDashboard({ campaignData = [], uploadId }: AnalyticsDashboardProps) {
  const [selectedKpi, setSelectedKpi] = useState<KpiType>('cpa');
  const [selectedDimension, setSelectedDimension] = useState<string>('state');
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date } | undefined>();
  const [chartType, setChartType] = useState<'line' | 'bar' | 'pie'>('line');
  const [isLoading, setIsLoading] = useState(false);

  // Available dimensions for analysis
  const availableDimensions = [
    { key: 'state', label: 'Geographic (State)' },
    { key: 'hour', label: 'Hour of Day' },
    { key: 'weekday', label: 'Day of Week' },
    { key: 'channel', label: 'Channel' },
    { key: 'marketingAngle', label: 'Marketing Angle' },
    { key: 'deviceType', label: 'Device Type' },
    { key: 'age', label: 'Age Group' },
    { key: 'coverageType', label: 'Coverage Type' }
  ];

  // Process campaign data for visualizations
  const processedData = useMemo(() => {
    if (!campaignData?.length) return { timeSeriesData: [], dimensionData: [], summaryMetrics: {} };

    // Apply date filter if set
    let filteredData = campaignData;
    if (dateRange?.from && dateRange?.to) {
      filteredData = campaignData.filter(row => {
        const rowDate = new Date(row.date);
        return rowDate >= dateRange.from! && rowDate <= dateRange.to!;
      });
    }

    // Calculate summary metrics
    const totalRevenue = filteredData.reduce((sum, row) => sum + (row.revenue || 0), 0);
    const totalVolume = filteredData.reduce((sum, row) => sum + (row.volume || 0), 0);
    const totalConversions = filteredData.reduce((sum, row) => sum + (row.conversions || 0), 0);
    
    const summaryMetrics = {
      cpa: totalConversions > 0 ? totalRevenue / totalConversions : 0,
      conversion_rate: totalVolume > 0 ? (totalConversions / totalVolume) * 100 : 0,
      volume: totalVolume,
      revenue: totalRevenue,
      conversions: totalConversions,
      avg_bid: totalVolume > 0 ? totalRevenue / totalVolume : 0
    };

    // Generate time series data
    const timeGroups = new Map<string, any[]>();
    filteredData.forEach(row => {
      const date = new Date(row.date).toISOString().split('T')[0];
      if (!timeGroups.has(date)) {
        timeGroups.set(date, []);
      }
      timeGroups.get(date)!.push(row);
    });

    const timeSeriesData = Array.from(timeGroups.entries())
      .map(([date, rows]) => {
        const dayRevenue = rows.reduce((sum, row) => sum + (row.revenue || 0), 0);
        const dayVolume = rows.reduce((sum, row) => sum + (row.volume || 0), 0);
        const dayConversions = rows.reduce((sum, row) => sum + (row.conversions || 0), 0);
        
        return {
          date: new Date(date),
          cpa: dayConversions > 0 ? dayRevenue / dayConversions : 0,
          conversion_rate: dayVolume > 0 ? (dayConversions / dayVolume) * 100 : 0,
          volume: dayVolume,
          revenue: dayRevenue,
          conversions: dayConversions,
          avg_bid: dayVolume > 0 ? dayRevenue / dayVolume : 0
        };
      })
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    // Generate dimension performance data
    const dimensionGroups = new Map<string, any[]>();
    filteredData.forEach(row => {
      const dimValue = row[selectedDimension];
      if (dimValue != null && dimValue.toString().toLowerCase() !== 'unknown') {
        const key = dimValue.toString();
        if (!dimensionGroups.has(key)) {
          dimensionGroups.set(key, []);
        }
        dimensionGroups.get(key)!.push(row);
      }
    });

    const dimensionData = Array.from(dimensionGroups.entries())
      .map(([value, rows]) => {
        const dimRevenue = rows.reduce((sum, row) => sum + (row.revenue || 0), 0);
        const dimVolume = rows.reduce((sum, row) => sum + (row.volume || 0), 0);
        const dimConversions = rows.reduce((sum, row) => sum + (row.conversions || 0), 0);
        
        return {
          name: value,
          cpa: dimConversions > 0 ? dimRevenue / dimConversions : 0,
          conversion_rate: dimVolume > 0 ? (dimConversions / dimVolume) * 100 : 0,
          volume: dimVolume,
          revenue: dimRevenue,
          conversions: dimConversions,
          avg_bid: dimVolume > 0 ? dimRevenue / dimVolume : 0,
          coverage: totalVolume > 0 ? (dimVolume / totalVolume) * 100 : 0
        };
      })
      .filter(item => item.volume > 0) // Only include dimensions with traffic
      .sort((a, b) => b[selectedKpi] - a[selectedKpi]);

    return { timeSeriesData, dimensionData, summaryMetrics };
  }, [campaignData, selectedKpi, selectedDimension, dateRange]);

  const formatValue = (value: number, format: string): string => {
    switch (format) {
      case 'currency':
        return `$${value.toFixed(2)}`;
      case 'percentage':
        return `${value.toFixed(2)}%`;
      case 'decimal':
        return value.toFixed(2);
      default:
        return Math.round(value).toLocaleString();
    }
  };

  const getTrendIcon = (current: number, previous: number, targetDirection: string) => {
    const isImproving = targetDirection === 'increase' ? current > previous : current < previous;
    return isImproving ? '📈' : '📉';
  };

  const exportData = () => {
    const csvData = processedData.dimensionData.map(item => ({
      Dimension: selectedDimension,
      Value: item.name,
      CPA: item.cpa.toFixed(2),
      'Conversion Rate': item.conversion_rate.toFixed(2),
      Volume: item.volume,
      Revenue: item.revenue.toFixed(2),
      Conversions: item.conversions,
      'Coverage %': item.coverage.toFixed(2)
    }));

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics_${selectedKpi}_${selectedDimension}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Object.values(KPI_DEFINITIONS).map((kpi) => (
          <Card 
            key={kpi.key} 
            className={`cursor-pointer transition-all hover:shadow-md ${
              selectedKpi === kpi.key ? 'ring-2 ring-primary' : ''
            }`}
            onClick={() => setSelectedKpi(kpi.key)}
          >
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary animate-count-up">
                {formatValue((processedData.summaryMetrics as any)[kpi.key] || 0, kpi.format)}
              </div>
              <div className="text-sm text-muted-foreground">{kpi.label}</div>
              {selectedKpi === kpi.key && (
                <Badge variant="default" className="mt-2">Active</Badge>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Analytics Controls
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="text-sm font-medium">Selected KPI</label>
              <Select value={selectedKpi} onValueChange={(value: KpiType) => setSelectedKpi(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(KPI_DEFINITIONS).map((kpi) => (
                    <SelectItem key={kpi.key} value={kpi.key}>
                      {kpi.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Dimension</label>
              <Select value={selectedDimension} onValueChange={setSelectedDimension}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableDimensions.map((dim) => (
                    <SelectItem key={dim.key} value={dim.key}>
                      {dim.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Chart Type</label>
              <Select value={chartType} onValueChange={(value: 'line' | 'bar' | 'pie') => setChartType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="line">Line Chart</SelectItem>
                  <SelectItem value="bar">Bar Chart</SelectItem>
                  <SelectItem value="pie">Pie Chart</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Date Range</label>
              <DateRangePicker
                date={dateRange}
                onDateChange={setDateRange}
              />
            </div>

            <div className="flex items-end">
              <Button onClick={exportData} variant="outline" size="sm" className="w-full">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Analytics Tabs */}
      <Tabs defaultValue="trends" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="trends">Time Trends</TabsTrigger>
          <TabsTrigger value="dimensions">Dimension Analysis</TabsTrigger>
          <TabsTrigger value="performance">Performance Comparison</TabsTrigger>
          <TabsTrigger value="distribution">Data Distribution</TabsTrigger>
        </TabsList>

        {/* Time Trends Tab */}
        <TabsContent value="trends">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                {KPI_DEFINITIONS[selectedKpi].label} Trends Over Time
              </CardTitle>
              <CardDescription>
                {KPI_DEFINITIONS[selectedKpi].description}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart 
                    data={processedData.timeSeriesData}
                    margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(date) => new Date(date).toLocaleDateString()}
                      tick={{ fontSize: 10 }}
                      angle={-45}
                      textAnchor="end"
                      height={60}
                      interval="preserveStartEnd"
                    />
                    <YAxis 
                      tick={{ fontSize: 10 }}
                      tickFormatter={(value) => formatValue(value, KPI_DEFINITIONS[selectedKpi].format)}
                    />
                    <Tooltip 
                      labelFormatter={(date) => new Date(date).toLocaleDateString()}
                      formatter={(value: number) => [
                        formatValue(value, KPI_DEFINITIONS[selectedKpi].format),
                        KPI_DEFINITIONS[selectedKpi].label
                      ]}
                      contentStyle={{ fontSize: 11 }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey={selectedKpi} 
                      stroke={CHART_COLORS[0]}
                      strokeWidth={2}
                      dot={{ fill: CHART_COLORS[0], strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Dimension Analysis Tab */}
        <TabsContent value="dimensions">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                {KPI_DEFINITIONS[selectedKpi].label} by {availableDimensions.find(d => d.key === selectedDimension)?.label}
              </CardTitle>
              <CardDescription>
                Performance breakdown across different {selectedDimension} values
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === 'bar' ? (
                    <BarChart 
                      data={processedData.dimensionData.slice(0, 15)}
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
                        tickFormatter={(value) => formatValue(value, KPI_DEFINITIONS[selectedKpi].format)}
                      />
                      <Tooltip 
                        formatter={(value: number, name) => [
                          formatValue(value, KPI_DEFINITIONS[selectedKpi].format),
                          KPI_DEFINITIONS[selectedKpi].label
                        ]}
                        contentStyle={{ fontSize: 11 }}
                      />
                      <Bar dataKey={selectedKpi} fill={CHART_COLORS[0]} />
                    </BarChart>
                  ) : chartType === 'pie' ? (
                    <PieChart>
                      <Pie
                        data={processedData.dimensionData.slice(0, 8)}
                        dataKey={selectedKpi}
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={120}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                      >
                        {processedData.dimensionData.slice(0, 8).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => formatValue(value, KPI_DEFINITIONS[selectedKpi].format)}
                        contentStyle={{ fontSize: 11 }}
                      />
                      <Legend 
                        verticalAlign="top"
                        wrapperStyle={{ fontSize: 11 }}
                      />
                    </PieChart>
                  ) : (
                    <LineChart 
                      data={processedData.dimensionData.slice(0, 15)}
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
                        tickFormatter={(value) => formatValue(value, KPI_DEFINITIONS[selectedKpi].format)}
                      />
                      <Tooltip 
                        formatter={(value: number) => [
                          formatValue(value, KPI_DEFINITIONS[selectedKpi].format),
                          KPI_DEFINITIONS[selectedKpi].label
                        ]}
                        contentStyle={{ fontSize: 11 }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey={selectedKpi} 
                        stroke={CHART_COLORS[0]}
                        strokeWidth={2}
                        dot={{ fill: CHART_COLORS[0], strokeWidth: 2, r: 4 }}
                      />
                    </LineChart>
                  )}
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Performance Comparison Tab */}
        <TabsContent value="performance">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Multi-KPI Performance Comparison
              </CardTitle>
              <CardDescription>
                Compare multiple metrics across {selectedDimension} values
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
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
        </TabsContent>

        {/* Data Distribution Tab */}
        <TabsContent value="distribution">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Volume Distribution</CardTitle>
                <CardDescription>Traffic volume across {selectedDimension} values</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={processedData.dimensionData.slice(0, 8)}
                        dataKey="volume"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                      >
                        {processedData.dimensionData.slice(0, 8).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: number) => value.toLocaleString()}
                        contentStyle={{ fontSize: 11 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Performance Scatter</CardTitle>
                <CardDescription>CPA vs Conversion Rate relationship</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart
                      data={processedData.dimensionData}
                      margin={{ top: 20, right: 20, bottom: 60, left: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
                      <XAxis 
                        type="number" 
                        dataKey="conversion_rate" 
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
                        dataKey="cpa" 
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
                          name === 'cpa' ? `$${Number(value).toFixed(2)}` : `${Number(value).toFixed(2)}%`,
                          name === 'cpa' ? 'CPA' : 'Conversion Rate'
                        ]}
                        labelFormatter={(name) => `${selectedDimension}: ${name}`}
                        contentStyle={{ fontSize: 11 }}
                      />
                      <Scatter dataKey="cpa" fill={CHART_COLORS[0]} />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
