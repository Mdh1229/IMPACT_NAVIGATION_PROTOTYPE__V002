
'use client';

import { useState, useEffect } from 'react';
import { Download, Filter, ArrowUp, ArrowDown, Target, TrendingUp, AlertTriangle, CheckCircle, ExternalLink, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Recommendation } from '@/lib/types';

interface FilterState {
  riskLevel: string;
  implementationDifficulty: string;
  sortBy: string;
  searchTerm: string;
}

export default function RecommendationsDashboard() {
  const { toast } = useToast();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [filteredRecommendations, setFilteredRecommendations] = useState<Recommendation[]>([]);
  const [filters, setFilters] = useState<FilterState>({
    riskLevel: 'all',
    implementationDifficulty: 'all',
    sortBy: 'priority_desc',
    searchTerm: ''
  });
  const [expandedRecommendation, setExpandedRecommendation] = useState<string | null>(null);

  // Load recommendations on mount
  useEffect(() => {
    const loadRecommendations = async () => {
      try {
        const savedResults = localStorage.getItem('analysisResults');
        if (savedResults) {
          const data = JSON.parse(savedResults);
          
          if (data.analysisId) {
            // Fetch real recommendations from API
            const response = await fetch(`/api/analysis/results?analysisId=${data.analysisId}`);
            if (response.ok) {
              const apiData = await response.json();
              setRecommendations(apiData.recommendations || []);
              return;
            }
          }
          
          // Fallback to stored data if API fails
          setRecommendations(data.recommendations || []);
        }
      } catch (error) {
        console.error('Failed to load analysis results:', error);
        toast({
          title: 'Loading Error',
          description: 'Failed to load analysis recommendations',
          variant: 'destructive'
        });
      }
    };

    loadRecommendations();
  }, [toast]);

  // Filter and sort recommendations
  useEffect(() => {
    let filtered = [...recommendations];

    // Apply filters
    if (filters.riskLevel !== 'all') {
      filtered = filtered.filter(rec => rec.riskLevel === filters.riskLevel);
    }

    if (filters.implementationDifficulty !== 'all') {
      filtered = filtered.filter(rec => rec.implementationDifficulty === filters.implementationDifficulty);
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

    setFilteredRecommendations(filtered);
  }, [recommendations, filters]);

  const updateFilter = (key: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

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

  const exportRecommendations = () => {
    const csvData = filteredRecommendations.map(rec => ({
      Title: rec.title,
      Description: rec.description,
      'Current CPA': rec.currentCpa,
      'Target CPA': rec.targetCpa,
      'Bid Adjustment %': rec.bidAdjustmentPct,
      'Expected Impact': rec.expectedImpact,
      'Risk Level': rec.riskLevel,
      'Priority Score': rec.businessPriorityScore,
      'Volume Coverage %': rec.volumeCoveragePercent,
      'Implementation Difficulty': rec.implementationDifficulty
    }));

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).join(','))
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

  const simulateImplementation = (recommendationId: string) => {
    setRecommendations(prev => prev.map(rec => 
      rec.id === recommendationId 
        ? { ...rec, isImplemented: true, implementedAt: new Date() }
        : rec
    ));

    toast({
      title: 'Implementation Logged',
      description: 'Recommendation marked as implemented (demo mode)'
    });
  };

  const summary = {
    total: recommendations.length,
    safe: recommendations.filter(r => r.riskLevel === 'SAFE').length,
    moderate: recommendations.filter(r => r.riskLevel === 'MODERATE').length,
    highRisk: recommendations.filter(r => r.riskLevel === 'HIGH_RISK').length,
    partnershipRisk: recommendations.filter(r => r.riskLevel === 'PARTNERSHIP_RISK').length,
    avgPriorityScore: recommendations.length > 0 
      ? Math.round(recommendations.reduce((sum, r) => sum + r.businessPriorityScore, 0) / recommendations.length)
      : 0,
    totalVolumeCoverage: Math.round(recommendations.reduce((sum, r) => sum + r.volumeCoveragePercent, 0)),
    implementedCount: recommendations.filter(r => r.isImplemented).length
  };

  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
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
          </div>

          <div className="flex justify-between items-center mt-4">
            <div className="text-sm text-muted-foreground">
              Showing {filteredRecommendations.length} of {recommendations.length} recommendations
            </div>
            <Button onClick={exportRecommendations} variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations List */}
      {filteredRecommendations.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No Recommendations Found</h3>
            <p className="text-muted-foreground">
              {recommendations.length === 0 
                ? 'Run an analysis to generate optimization recommendations'
                : 'Try adjusting your filters to see more results'
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredRecommendations.map((recommendation) => (
            <Card key={recommendation.id} className="hover:shadow-md transition-shadow">
              <Collapsible>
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
                      </div>
                      
                      <div className="flex items-center space-x-2 ml-4">
                        <Badge variant="outline" className="text-xs">
                          Score: {recommendation.businessPriorityScore}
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
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                      <div className="text-center p-2 bg-muted rounded">
                        <div className="text-lg font-bold text-primary">
                          {recommendation.bidAdjustmentPct > 0 ? '+' : ''}{recommendation.bidAdjustmentPct.toFixed(1)}%
                        </div>
                        <div className="text-xs text-muted-foreground">Bid Adjustment</div>
                      </div>
                      
                      <div className="text-center p-2 bg-muted rounded">
                        <div className="text-lg font-bold text-green-600">
                          ${recommendation.currentCpa}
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
                          {recommendation.volumeCoveragePercent.toFixed(1)}%
                        </div>
                        <div className="text-xs text-muted-foreground">Coverage</div>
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
                            <span className="font-medium">${recommendation.currentRevenue.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Current Conversions:</span>
                            <span className="font-medium">{recommendation.currentConversions}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Target CPA:</span>
                            <span className="font-medium">${recommendation.targetCpa}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Expected CPA Change:</span>
                            <span className={`font-medium ${recommendation.expectedCpaChange < 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {recommendation.expectedCpaChange > 0 ? '+' : ''}{recommendation.expectedCpaChange.toFixed(1)}%
                            </span>
                          </div>
                          {recommendation.pValue && (
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Statistical Significance:</span>
                              <span className="font-medium">p = {recommendation.pValue.toFixed(4)}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Implementation Details */}
                      <div className="space-y-4">
                        <h4 className="font-medium flex items-center gap-2">
                          <Target className="h-4 w-4" />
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
                            <span className="text-sm text-muted-foreground">Segment:</span>
                            <span className="font-medium">{recommendation.segmentDescription}</span>
                          </div>
                          
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Expected Impact:</span>
                            <span className="font-medium">{recommendation.expectedImpact}</span>
                          </div>
                          
                          {recommendation.effectSize && (
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Effect Size:</span>
                              <span className="font-medium">{recommendation.effectSize.toFixed(2)}</span>
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2 pt-2">
                          {!recommendation.isImplemented ? (
                            <>
                              <Button 
                                size="sm" 
                                onClick={() => simulateImplementation(recommendation.id)}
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
      )}
    </div>
  );
}
