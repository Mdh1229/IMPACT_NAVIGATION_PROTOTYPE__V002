
'use client';

import { useState, useEffect, useMemo } from 'react';
import { 
  Download, Filter, ArrowUp, ArrowDown, Target, TrendingUp, AlertTriangle, 
  CheckCircle, ExternalLink, BarChart3, RefreshCw, Play, Settings,
  DollarSign, Users, Activity, Zap, Eye, Clock, MapPin
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { Recommendation, Analysis } from '@/lib/types';

interface FilterState {
  riskLevel: string;
  implementationDifficulty: string;
  sortBy: string;
  searchTerm: string;
  minPriorityScore: number;
}

interface RecommendationsState {
  recommendations: Recommendation[];
  analysis: Analysis | null;
  uploads: any[];
  selectedUpload: string | null;
  isLoading: boolean;
  error: string | null;
  lastRefresh: Date | null;
}

export default function IntelligentRecommendationsDashboard() {
  const { toast } = useToast();
  const [state, setState] = useState<RecommendationsState>({
    recommendations: [],
    analysis: null,
    uploads: [],
    selectedUpload: null,
    isLoading: true,
    error: null,
    lastRefresh: null
  });

  const [filters, setFilters] = useState<FilterState>({
    riskLevel: 'all',
    implementationDifficulty: 'all',
    sortBy: 'priority_desc',
    searchTerm: '',
    minPriorityScore: 0
  });

  const [expandedRecommendation, setExpandedRecommendation] = useState<string | null>(null);

  // Load data on mount
  useEffect(() => {
    loadInitialData();
  }, []);

  // Load recommendations when upload changes
  useEffect(() => {
    if (state.selectedUpload) {
      loadRecommendations(state.selectedUpload);
    }
  }, [state.selectedUpload]);

  const loadInitialData = async () => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      // Check for stored analysis results first
      const storedResults = localStorage.getItem('analysisResults');
      if (storedResults) {
        try {
          const data = JSON.parse(storedResults);
          if (data.analysisId) {
            await loadRecommendations(null, data.analysisId);
            return;
          }
        } catch (error) {
          console.warn('Failed to parse stored analysis results:', error);
        }
      }

      // Load available uploads with analyses
      const uploadsResponse = await fetch('/api/data/uploads?status=completed');
      if (!uploadsResponse.ok) throw new Error('Failed to load uploads');
      
      const uploadsData = await uploadsResponse.json();
      const uploads = uploadsData.uploads.filter((upload: any) => upload.analysesCount > 0) || [];
      
      setState(prev => ({
        ...prev,
        uploads,
        selectedUpload: uploads.length > 0 ? uploads[0].id : null,
        lastRefresh: new Date()
      }));

      if (uploads.length === 0) {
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

  const loadRecommendations = async (uploadId: string | null = null, analysisId: string | null = null) => {
    try {
      setState(prev => ({ ...prev, isLoading: true, error: null }));

      let apiUrl = '/api/analysis/results';
      if (analysisId) {
        apiUrl += `?analysisId=${analysisId}`;
      } else if (uploadId) {
        apiUrl += `?uploadId=${uploadId}`;
      } else {
        throw new Error('Either uploadId or analysisId is required');
      }

      const response = await fetch(apiUrl);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to load recommendations');
      }

      const data = await response.json();
      
      setState(prev => ({
        ...prev,
        recommendations: data.recommendations || [],
        analysis: data.analysis || null,
        isLoading: false,
        lastRefresh: new Date()
      }));

      if (data.recommendations?.length > 0) {
        toast({
          title: 'Recommendations Loaded',
          description: `Loaded ${data.recommendations.length} optimization recommendations`
        });
      } else {
        toast({
          title: 'No Recommendations Found',
          description: 'Run an analysis to generate optimization recommendations',
          variant: 'destructive'
        });
      }

    } catch (error) {
      console.error('Failed to load recommendations:', error);
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to load recommendations',
        isLoading: false
      }));
      
      toast({
        title: 'Loading Error',
        description: error instanceof Error ? error.message : 'Failed to load recommendations',
        variant: 'destructive'
      });
    }
  };

  // Filter and sort recommendations
  const filteredRecommendations = useMemo(() => {
    let filtered = [...state.recommendations];

    // Apply filters
    if (filters.riskLevel !== 'all') {
      filtered = filtered.filter(rec => rec.riskLevel === filters.riskLevel);
    }

    if (filters.implementationDifficulty !== 'all') {
      filtered = filtered.filter(rec => rec.implementationDifficulty === filters.implementationDifficulty);
    }

    if (filters.minPriorityScore > 0) {
      filtered = filtered.filter(rec => rec.businessPriorityScore >= filters.minPriorityScore);
    }

    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(rec => 
        rec.title.toLowerCase().includes(searchLower) ||
        rec.description.toLowerCase().includes(searchLower) ||
        rec.segmentDescription.toLowerCase().includes(searchLower)
      );
    }

    // Apply sorting
    switch (filters.sortBy) {
      case 'priority_desc':
        filtered.sort((a, b) => b.businessPriorityScore - a.businessPriorityScore);
        break;
      case 'priority_asc':
        filtered.sort((a, b) => a.businessPriorityScore - b.businessPriorityScore);
        break;
      case 'impact_desc':
        filtered.sort((a, b) => Math.abs(b.expectedCpaChange) - Math.abs(a.expectedCpaChange));
        break;
      case 'volume_desc':
        filtered.sort((a, b) => b.volumeCoveragePercent - a.volumeCoveragePercent);
        break;
      case 'risk_asc':
        const riskOrder = { 'SAFE': 1, 'MODERATE': 2, 'HIGH_RISK': 3, 'PARTNERSHIP_RISK': 4 };
        filtered.sort((a, b) => riskOrder[a.riskLevel] - riskOrder[b.riskLevel]);
        break;
      default:
        break;
    }

    return filtered;
  }, [state.recommendations, filters]);

  const updateFilter = (key: keyof FilterState, value: string | number) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const summary = useMemo(() => {
    const recs = state.recommendations;
    return {
      total: recs.length,
      safe: recs.filter(r => r.riskLevel === 'SAFE').length,
      moderate: recs.filter(r => r.riskLevel === 'MODERATE').length,
      highRisk: recs.filter(r => r.riskLevel === 'HIGH_RISK').length,
      partnershipRisk: recs.filter(r => r.riskLevel === 'PARTNERSHIP_RISK').length,
      avgPriorityScore: recs.length > 0 
        ? Math.round(recs.reduce((sum, r) => sum + Number(r.businessPriorityScore), 0) / recs.length)
        : 0,
      totalVolumeCoverage: Math.round(recs.reduce((sum, r) => sum + Number(r.volumeCoveragePercent), 0)),
      implementedCount: recs.filter(r => r.isImplemented).length,
      potentialSavings: recs
        .filter(r => r.expectedCpaChange < 0 && r.riskLevel === 'SAFE')
        .reduce((sum, r) => sum + Math.abs(r.expectedCpaChange) * r.currentRevenue / 100, 0)
    };
  }, [state.recommendations]);

  const getRiskLevelColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'SAFE': return 'bg-green-100 text-green-800 border-green-200';
      case 'MODERATE': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'HIGH_RISK': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'PARTNERSHIP_RISK': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'LOW': return 'bg-green-100 text-green-800';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800';
      case 'HIGH': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const runNewAnalysis = () => {
    // Navigate to analysis page
    window.location.href = '/analysis';
  };

  const refreshRecommendations = () => {
    if (state.selectedUpload) {
      loadRecommendations(state.selectedUpload);
    } else {
      loadInitialData();
    }
  };

  const exportRecommendations = () => {
    const csvData = filteredRecommendations.map(rec => ({
      Title: rec.title,
      Description: rec.description,
      Segment: rec.segmentDescription,
      'Current CPA': rec.currentCpa,
      'Target CPA': rec.targetCpa,
      'Bid Adjustment %': rec.bidAdjustmentPct,
      'Expected CPA Change %': rec.expectedCpaChange,
      'Priority Score': rec.businessPriorityScore,
      'Risk Level': rec.riskLevel,
      'Implementation Difficulty': rec.implementationDifficulty,
      'Volume Coverage %': rec.volumeCoveragePercent,
      'P-Value': rec.pValue || 'N/A',
      'Effect Size': rec.effectSize || 'N/A',
      'Implemented': rec.isImplemented ? 'Yes' : 'No'
    }));

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).map(val => 
        typeof val === 'string' && val.includes(',') ? `"${val}"` : val
      ).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campaign_recommendations_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: 'Export Complete',
      description: `Exported ${filteredRecommendations.length} recommendations`
    });
  };

  const simulateImplementation = async (recommendationId: string) => {
    // In a real implementation, this would call an API to mark as implemented
    setState(prev => ({
      ...prev,
      recommendations: prev.recommendations.map(rec => 
        rec.id === recommendationId 
          ? { ...rec, isImplemented: true, implementedAt: new Date() }
          : rec
      )
    }));

    toast({
      title: 'Implementation Logged',
      description: 'Recommendation marked as implemented'
    });
  };

  if (state.isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-4 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Optimization Recommendations
              </CardTitle>
              <CardDescription>
                Statistically-backed recommendations for campaign optimization
                {state.lastRefresh && (
                  <span className="ml-2 text-xs">
                    Last updated: {state.lastRefresh.toLocaleTimeString()}
                  </span>
                )}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={runNewAnalysis} variant="default" size="sm">
                <Play className="h-4 w-4 mr-2" />
                New Analysis
              </Button>
              <Button onClick={refreshRecommendations} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button onClick={exportRecommendations} variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        {state.uploads.length > 0 && (
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                        {upload.partnerName} - {upload.filename} ({upload.analysesCount} analyses)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {state.analysis && (
                <div>
                  <label className="text-sm font-medium">Analysis Status</label>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="default">
                      {state.analysis.status}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {state.analysis.completedAt && 
                        `Completed ${new Date(state.analysis.completedAt).toLocaleDateString()}`
                      }
                    </span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Error State */}
      {state.error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {state.error}
            <Button onClick={refreshRecommendations} variant="outline" size="sm" className="ml-4">
              Try Again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Empty State */}
      {!state.isLoading && !state.error && state.recommendations.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No Recommendations Available</h3>
            <p className="text-muted-foreground mb-4">
              Run an analysis to generate optimization recommendations for your campaign data
            </p>
            <Button onClick={runNewAnalysis}>
              <Play className="h-4 w-4 mr-2" />
              Run Analysis
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Summary Cards */}
      {state.recommendations.length > 0 && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-primary animate-count-up">
                  {summary.total}
                </div>
                <div className="text-sm text-muted-foreground">Total Recommendations</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-green-600 animate-count-up">
                  {summary.safe}
                </div>
                <div className="text-sm text-muted-foreground">Safe to Implement</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-blue-600 animate-count-up">
                  {summary.avgPriorityScore}
                </div>
                <div className="text-sm text-muted-foreground">Avg Priority Score</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-purple-600 animate-count-up">
                  {summary.totalVolumeCoverage}%
                </div>
                <div className="text-sm text-muted-foreground">Volume Coverage</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-3xl font-bold text-orange-600 animate-count-up">
                  ${Math.round(summary.potentialSavings).toLocaleString()}
                </div>
                <div className="text-sm text-muted-foreground">Potential Savings</div>
              </CardContent>
            </Card>
          </div>

          {/* Filters and Controls */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filters & Controls
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
                {/* Search */}
                <div className="lg:col-span-2">
                  <Input
                    placeholder="Search recommendations..."
                    value={filters.searchTerm}
                    onChange={(e) => updateFilter('searchTerm', e.target.value)}
                  />
                </div>

                {/* Risk Level Filter */}
                <Select value={filters.riskLevel} onValueChange={(value) => updateFilter('riskLevel', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Risk Level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Risk Levels</SelectItem>
                    <SelectItem value="SAFE">Safe</SelectItem>
                    <SelectItem value="MODERATE">Moderate</SelectItem>
                    <SelectItem value="HIGH_RISK">High Risk</SelectItem>
                    <SelectItem value="PARTNERSHIP_RISK">Partnership Risk</SelectItem>
                  </SelectContent>
                </Select>

                {/* Implementation Difficulty Filter */}
                <Select value={filters.implementationDifficulty} onValueChange={(value) => updateFilter('implementationDifficulty', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Difficulty" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Difficulties</SelectItem>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                  </SelectContent>
                </Select>

                {/* Sort By */}
                <Select value={filters.sortBy} onValueChange={(value) => updateFilter('sortBy', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sort By" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="priority_desc">Priority (High to Low)</SelectItem>
                    <SelectItem value="priority_asc">Priority (Low to High)</SelectItem>
                    <SelectItem value="impact_desc">Impact (High to Low)</SelectItem>
                    <SelectItem value="volume_desc">Volume Coverage</SelectItem>
                    <SelectItem value="risk_asc">Risk Level (Low to High)</SelectItem>
                  </SelectContent>
                </Select>

                {/* Min Priority Score */}
                <div>
                  <Input
                    type="number"
                    placeholder="Min Priority Score"
                    value={filters.minPriorityScore || ''}
                    onChange={(e) => updateFilter('minPriorityScore', Number(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="flex justify-between items-center mt-4">
                <div className="text-sm text-muted-foreground">
                  Showing {filteredRecommendations.length} of {state.recommendations.length} recommendations
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {summary.implementedCount} implemented
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recommendations List */}
          <div className="space-y-4">
            {filteredRecommendations.map((recommendation) => (
              <Card key={recommendation.id} className="hover:shadow-md transition-shadow">
                <Collapsible
                  open={expandedRecommendation === recommendation.id}
                  onOpenChange={(open) => setExpandedRecommendation(open ? recommendation.id : null)}
                >
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/30 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg flex items-center gap-2">
                            {recommendation.bidAdjustmentPct > 0 ? (
                              <ArrowUp className="h-4 w-4 text-red-500" />
                            ) : (
                              <ArrowDown className="h-4 w-4 text-green-500" />
                            )}
                            {recommendation.title}
                            {recommendation.isImplemented && (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            )}
                          </CardTitle>
                          <CardDescription className="mt-1">
                            {recommendation.description}
                          </CardDescription>
                          <div className="mt-2 text-sm text-muted-foreground">
                            {recommendation.segmentDescription}
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2 ml-4">
                          <Badge variant="outline" className="text-xs">
                            Score: {Math.round(recommendation.businessPriorityScore)}
                          </Badge>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${getRiskLevelColor(recommendation.riskLevel)}`}
                          >
                            {recommendation.riskLevel.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>

                      {/* Quick Metrics */}
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4">
                        <div className="text-center p-2 bg-muted rounded">
                          <div className="text-lg font-bold text-primary">
                            {recommendation.bidAdjustmentPct > 0 ? '+' : ''}{recommendation.bidAdjustmentPct.toFixed(1)}%
                          </div>
                          <div className="text-xs text-muted-foreground">Bid Adjustment</div>
                        </div>
                        
                        <div className="text-center p-2 bg-muted rounded">
                          <div className="text-lg font-bold text-green-600">
                            ${Number(recommendation.currentCpa).toFixed(2)}
                          </div>
                          <div className="text-xs text-muted-foreground">Current CPA</div>
                        </div>
                        
                        <div className="text-center p-2 bg-muted rounded">
                          <div className="text-lg font-bold text-blue-600">
                            {recommendation.currentVolume.toLocaleString()}
                          </div>
                          <div className="text-xs text-muted-foreground">Volume</div>
                        </div>
                        
                        <div className="text-center p-2 bg-muted rounded">
                          <div className="text-lg font-bold text-purple-600">
                            {Number(recommendation.volumeCoveragePercent).toFixed(1)}%
                          </div>
                          <div className="text-xs text-muted-foreground">Coverage</div>
                        </div>

                        <div className="text-center p-2 bg-muted rounded">
                          <div className={`text-lg font-bold ${recommendation.expectedCpaChange < 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {recommendation.expectedCpaChange > 0 ? '+' : ''}{recommendation.expectedCpaChange.toFixed(1)}%
                          </div>
                          <div className="text-xs text-muted-foreground">Expected Change</div>
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <CardContent className="pt-0">
                      <Separator className="mb-4" />
                      
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Detailed Metrics */}
                        <div className="space-y-4">
                          <h4 className="font-medium flex items-center gap-2">
                            <BarChart3 className="h-4 w-4" />
                            Performance Metrics
                          </h4>
                          
                          <div className="space-y-3">
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Current Revenue:</span>
                              <span className="font-medium">${Number(recommendation.currentRevenue).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Current Conversions:</span>
                              <span className="font-medium">{recommendation.currentConversions}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Target CPA:</span>
                              <span className="font-medium">${Number(recommendation.targetCpa)}</span>
                            </div>
                            {recommendation.pValue && (
                              <div className="flex justify-between">
                                <span className="text-sm text-muted-foreground">Statistical Significance:</span>
                                <span className="font-medium">p = {Number(recommendation.pValue).toFixed(4)}</span>
                              </div>
                            )}
                            {recommendation.effectSize && (
                              <div className="flex justify-between">
                                <span className="text-sm text-muted-foreground">Effect Size:</span>
                                <span className="font-medium">{Number(recommendation.effectSize).toFixed(2)}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Implementation Details */}
                        <div className="space-y-4">
                          <h4 className="font-medium flex items-center gap-2">
                            <Settings className="h-4 w-4" />
                            Implementation
                          </h4>
                          
                          <div className="space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-muted-foreground">Difficulty:</span>
                              <Badge className={getDifficultyColor(recommendation.implementationDifficulty)}>
                                {recommendation.implementationDifficulty}
                              </Badge>
                            </div>
                            
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Expected Impact:</span>
                              <span className="font-medium">{recommendation.expectedImpact}</span>
                            </div>
                            
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Priority Score:</span>
                              <span className="font-medium">{Math.round(recommendation.businessPriorityScore)}</span>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex gap-2 pt-2">
                            {!recommendation.isImplemented ? (
                              <>
                                <Button 
                                  size="sm" 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    simulateImplementation(recommendation.id);
                                  }}
                                  className="flex-1"
                                >
                                  Mark as Implemented
                                </Button>
                                <Button size="sm" variant="outline">
                                  <ExternalLink className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <div className="flex items-center gap-2 text-sm text-green-600">
                                <CheckCircle className="h-4 w-4" />
                                Implemented {recommendation.implementedAt && 
                                  new Date(recommendation.implementedAt).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Risk Warning */}
                      {(recommendation.riskLevel === 'HIGH_RISK' || recommendation.riskLevel === 'PARTNERSHIP_RISK') && (
                        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                          <div className="flex items-start gap-2">
                            <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5" />
                            <div className="text-sm">
                              <div className="font-medium text-red-800">High Risk Implementation</div>
                              <div className="text-red-700 mt-1">
                                {recommendation.riskLevel === 'PARTNERSHIP_RISK' 
                                  ? 'This adjustment may significantly impact volume or partnership relationships. Coordinate with stakeholders before implementation.'
                                  : 'This adjustment carries elevated risk. Monitor performance closely after implementation.'
                                }
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
