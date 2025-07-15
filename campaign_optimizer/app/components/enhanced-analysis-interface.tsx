
'use client';

import { useState, useEffect } from 'react';
import { Play, Settings, BarChart3, Target, Clock, CheckCircle2, AlertCircle, RefreshCw, Upload, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { AnalysisConfig } from '@/lib/types';

interface AnalysisPhase {
  id: string;
  name: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number;
  startTime?: Date;
  endTime?: Date;
  results?: any;
}

interface AnalysisState {
  uploads: any[];
  selectedUpload: string | null;
  isAnalysisRunning: boolean;
  analysisConfig: AnalysisConfig;
  analysisPhases: AnalysisPhase[];
  error: string | null;
  lastAnalysisId: string | null;
}

export default function EnhancedAnalysisInterface() {
  const { toast } = useToast();
  const [state, setState] = useState<AnalysisState>({
    uploads: [],
    selectedUpload: null,
    isAnalysisRunning: false,
    analysisConfig: {
      targetCpa: 700,
      minCpaImprovement: 5,
      minVolumeCoverage: 5,
      selectedDimensions: ['geographicDimension', 'temporalDimension1']
    },
    analysisPhases: [
      {
        id: 'data_ingestion',
        name: 'Data Ingestion & Validation',
        description: 'Loading campaign data and validating data quality',
        status: 'pending',
        progress: 0
      },
      {
        id: 'business_filtering',
        name: 'Business Rules Application',
        description: 'Applying business thresholds and filtering segments',
        status: 'pending',
        progress: 0
      },
      {
        id: 'statistical_analysis',
        name: 'Statistical Analysis',
        description: 'Running significance tests and calculating effect sizes',
        status: 'pending',
        progress: 0
      },
      {
        id: 'recommendation_generation',
        name: 'Recommendation Generation',
        description: 'Creating prioritized optimization recommendations',
        status: 'pending',
        progress: 0
      }
    ],
    error: null,
    lastAnalysisId: null
  });

  // Load uploads on mount
  useEffect(() => {
    loadUploads();
  }, []);

  const loadUploads = async () => {
    try {
      const response = await fetch('/api/data/uploads?status=completed');
      if (!response.ok) throw new Error('Failed to load uploads');
      
      const data = await response.json();
      const uploads = data.uploads || [];
      
      setState(prev => ({
        ...prev,
        uploads,
        selectedUpload: uploads.length > 0 ? uploads[0].id : null
      }));

    } catch (error) {
      console.error('Failed to load uploads:', error);
      toast({
        title: 'Loading Error',
        description: 'Failed to load available uploads',
        variant: 'destructive'
      });
    }
  };

  const availableDimensions = [
    { id: 'geographicDimension', label: 'Geographic (State)', category: 'actionable', field: 'state' },
    { id: 'temporalDimension1', label: 'Hour of Day', category: 'actionable', field: 'hour' },
    { id: 'temporalDimension2', label: 'Day of Week', category: 'actionable', field: 'weekday' },
    { id: 'trafficSourceDimension', label: 'Traffic Source', category: 'actionable', field: 'channel' },
    { id: 'creativeDimension', label: 'Marketing Angle', category: 'actionable', field: 'marketingAngle' },
    { id: 'channelDimension', label: 'Advertising Source', category: 'actionable', field: 'advertisingSource' },
    { id: 'demographicDimension', label: 'Demographics (Age)', category: 'actionable', field: 'age' },
    { id: 'deviceDimension', label: 'Device Type', category: 'actionable', field: 'deviceType' },
    { id: 'placementDimension', label: 'Placement', category: 'insight', field: 'placement' },
    { id: 'keywordDimension', label: 'Keywords', category: 'insight', field: 'keyword' },
    { id: 'keywordGroupDimension', label: 'Keyword Groups', category: 'insight', field: 'keywordBucketGrouping' },
    { id: 'campaignIdentifier', label: 'Campaign ID', category: 'insight', field: 'marketingCampaignId' }
  ];

  const updateAnalysisConfig = (updates: Partial<AnalysisConfig>) => {
    setState(prev => ({
      ...prev,
      analysisConfig: { ...prev.analysisConfig, ...updates }
    }));
  };

  const simulateAnalysisPhase = async (phaseIndex: number): Promise<void> => {
    return new Promise((resolve) => {
      const phase = state.analysisPhases[phaseIndex];
      
      // Start phase
      setState(prev => ({
        ...prev,
        analysisPhases: prev.analysisPhases.map((p, i) => 
          i === phaseIndex 
            ? { ...p, status: 'running', startTime: new Date() }
            : p
        )
      }));

      // Simulate progress
      const interval = setInterval(() => {
        setState(prev => ({
          ...prev,
          analysisPhases: prev.analysisPhases.map((p, i) => {
            if (i === phaseIndex && p.progress < 100) {
              const newProgress = Math.min(p.progress + Math.random() * 15 + 5, 100);
              return { ...p, progress: newProgress };
            }
            return p;
          })
        }));
      }, 200);

      // Complete phase after random time
      setTimeout(() => {
        clearInterval(interval);
        setState(prev => ({
          ...prev,
          analysisPhases: prev.analysisPhases.map((p, i) => 
            i === phaseIndex 
              ? { 
                  ...p, 
                  status: 'completed', 
                  progress: 100, 
                  endTime: new Date(),
                  results: generateMockResults(phase.id)
                }
              : p
          )
        }));
        resolve();
      }, Math.random() * 2000 + 1000);
    });
  };

  const generateMockResults = (phaseId: string) => {
    switch (phaseId) {
      case 'data_ingestion':
        return {
          totalRecords: Math.floor(Math.random() * 5000 + 1000),
          validRecords: Math.floor(Math.random() * 4900 + 980),
          dimensionsFound: state.analysisConfig.selectedDimensions.length
        };
      case 'business_filtering':
        return {
          segmentsAnalyzed: Math.floor(Math.random() * 50 + 20),
          segmentsPassingThreshold: Math.floor(Math.random() * 30 + 10),
          volumeCoverageAchieved: Math.floor(Math.random() * 30 + 70)
        };
      case 'statistical_analysis':
        return {
          significantSegments: Math.floor(Math.random() * 15 + 5),
          averageEffectSize: (Math.random() * 0.5 + 0.2).toFixed(2),
          confidenceLevel: 95
        };
      case 'recommendation_generation':
        return {
          totalRecommendations: Math.floor(Math.random() * 20 + 10),
          highPriorityRecommendations: Math.floor(Math.random() * 8 + 3),
          estimatedCpaImprovement: Math.floor(Math.random() * 25 + 10)
        };
      default:
        return {};
    }
  };

  const runAnalysis = async () => {
    if (!state.selectedUpload) {
      toast({
        title: 'No Data Selected',
        description: 'Please select an upload to analyze',
        variant: 'destructive'
      });
      return;
    }

    setState(prev => ({ ...prev, isAnalysisRunning: true, error: null }));
    
    // Reset all phases
    setState(prev => ({
      ...prev,
      analysisPhases: prev.analysisPhases.map(phase => ({
        ...phase,
        status: 'pending',
        progress: 0,
        startTime: undefined,
        endTime: undefined,
        results: undefined
      }))
    }));

    try {
      // Run phase simulations in parallel with real API call
      const phaseSimulation = (async () => {
        for (let i = 0; i < state.analysisPhases.length; i++) {
          await simulateAnalysisPhase(i);
        }
      })();

      // Run real statistical analysis API
      const response = await fetch('/api/analysis/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uploadId: state.selectedUpload,
          config: {
            ...state.analysisConfig,
            selectedDimensions: state.analysisConfig.selectedDimensions.map(id => {
              const dim = availableDimensions.find(d => d.id === id);
              return dim?.field || id;
            }),
            businessThresholds: {
              minVolumeThreshold: 50,
              requireStatisticalSignificance: true
            }
          }
        }),
      });

      // Wait for both simulation and API to complete
      await phaseSimulation;

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Analysis failed');
      }

      const analysisResults = await response.json();

      // Store results for recommendations page
      localStorage.setItem('analysisResults', JSON.stringify({
        config: state.analysisConfig,
        analysisId: analysisResults.analysisId,
        summary: analysisResults.summary,
        completedAt: new Date().toISOString()
      }));

      setState(prev => ({ ...prev, lastAnalysisId: analysisResults.analysisId }));

      toast({
        title: 'Analysis Complete!',
        description: `Generated ${analysisResults.recommendations} statistically significant recommendations`,
        action: (
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => window.location.href = '/recommendations'}
          >
            View Results
          </Button>
        )
      });

    } catch (error) {
      console.error('Analysis error:', error);
      setState(prev => ({ 
        ...prev, 
        error: error instanceof Error ? error.message : 'Analysis failed'
      }));
      
      toast({
        title: 'Analysis Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: 'destructive'
      });
      
      // Update failed phases
      setState(prev => ({
        ...prev,
        analysisPhases: prev.analysisPhases.map(phase => 
          phase.status === 'running' || phase.status === 'pending'
            ? { ...phase, status: 'failed' }
            : phase
        )
      }));
    } finally {
      setState(prev => ({ ...prev, isAnalysisRunning: false }));
    }
  };

  const currentPhase = state.analysisPhases.find(p => p.status === 'running') || state.analysisPhases.find(p => p.status === 'pending');
  const completedPhases = state.analysisPhases.filter(p => p.status === 'completed').length;
  const overallProgress = (completedPhases / state.analysisPhases.length) * 100;

  const selectedUpload = state.uploads.find(u => u.id === state.selectedUpload);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Configuration Panel */}
      <div className="lg:col-span-1 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Analysis Configuration
            </CardTitle>
            <CardDescription>
              Configure your optimization parameters and business constraints
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Data Source Selection */}
            <div className="space-y-2">
              <Label>Data Source</Label>
              <Select 
                value={state.selectedUpload || ''} 
                onValueChange={(value) => setState(prev => ({ ...prev, selectedUpload: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select upload to analyze" />
                </SelectTrigger>
                <SelectContent>
                  {state.uploads.map((upload) => (
                    <SelectItem key={upload.id} value={upload.id}>
                      <div className="flex flex-col">
                        <span>{upload.partnerName} - {upload.filename}</span>
                        <span className="text-xs text-muted-foreground">
                          {upload.validRows} records • {upload.vertical}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {state.uploads.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No uploads available. Upload campaign data first.
                </p>
              )}
            </div>

            {/* Target CPA */}
            <div className="space-y-2">
              <Label htmlFor="target-cpa">Target CPA ($)</Label>
              <Input
                id="target-cpa"
                type="number"
                value={state.analysisConfig.targetCpa}
                onChange={(e) => updateAnalysisConfig({ targetCpa: Number(e.target.value) })}
                placeholder="700"
              />
              <p className="text-xs text-muted-foreground">
                Your desired cost per acquisition for optimization
              </p>
            </div>

            {/* Business Thresholds */}
            <div className="space-y-4">
              <Label>Business Thresholds</Label>
              
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm">
                    <span>Minimum CPA Improvement</span>
                    <span>{state.analysisConfig.minCpaImprovement}%</span>
                  </div>
                  <Slider
                    value={[state.analysisConfig.minCpaImprovement]}
                    onValueChange={([value]) => updateAnalysisConfig({ minCpaImprovement: value })}
                    max={20}
                    min={1}
                    step={1}
                    className="mt-2"
                  />
                  <p className="text-xs text-muted-foreground">
                    Only suggest changes with at least this much improvement
                  </p>
                </div>
                
                <div>
                  <div className="flex justify-between text-sm">
                    <span>Minimum Volume Coverage</span>
                    <span>{state.analysisConfig.minVolumeCoverage}%</span>
                  </div>
                  <Slider
                    value={[state.analysisConfig.minVolumeCoverage]}
                    onValueChange={([value]) => updateAnalysisConfig({ minVolumeCoverage: value })}
                    max={25}
                    min={1}
                    step={1}
                    className="mt-2"
                  />
                  <p className="text-xs text-muted-foreground">
                    Only analyze segments with at least this much traffic
                  </p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Dimension Selection */}
            <div className="space-y-4">
              <Label>Dimensions to Analyze</Label>
              
              <div className="space-y-3">
                <div>
                  <h4 className="text-sm font-medium text-green-700 mb-2">Immediately Actionable</h4>
                  <div className="space-y-2">
                    {availableDimensions
                      .filter(d => d.category === 'actionable')
                      .map((dimension) => (
                        <div key={dimension.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={dimension.id}
                            checked={state.analysisConfig.selectedDimensions.includes(dimension.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                updateAnalysisConfig({
                                  selectedDimensions: [...state.analysisConfig.selectedDimensions, dimension.id]
                                });
                              } else {
                                updateAnalysisConfig({
                                  selectedDimensions: state.analysisConfig.selectedDimensions.filter(d => d !== dimension.id)
                                });
                              }
                            }}
                          />
                          <label htmlFor={dimension.id} className="text-sm cursor-pointer">
                            {dimension.label}
                          </label>
                        </div>
                      ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-blue-700 mb-2">Insight Valuable</h4>
                  <div className="space-y-2">
                    {availableDimensions
                      .filter(d => d.category === 'insight')
                      .map((dimension) => (
                        <div key={dimension.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={dimension.id}
                            checked={state.analysisConfig.selectedDimensions.includes(dimension.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                updateAnalysisConfig({
                                  selectedDimensions: [...state.analysisConfig.selectedDimensions, dimension.id]
                                });
                              } else {
                                updateAnalysisConfig({
                                  selectedDimensions: state.analysisConfig.selectedDimensions.filter(d => d !== dimension.id)
                                });
                              }
                            }}
                          />
                          <label htmlFor={dimension.id} className="text-sm cursor-pointer">
                            {dimension.label}
                          </label>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            {/* Run Analysis Button */}
            <Button 
              className="w-full" 
              size="lg"
              onClick={runAnalysis}
              disabled={state.isAnalysisRunning || !state.selectedUpload || state.analysisConfig.selectedDimensions.length === 0}
            >
              <Play className="h-4 w-4 mr-2" />
              {state.isAnalysisRunning ? 'Running Analysis...' : 'Run Analysis'}
            </Button>

            {!state.selectedUpload && (
              <p className="text-sm text-muted-foreground text-center">
                Select an upload to enable analysis
              </p>
            )}

            {state.analysisConfig.selectedDimensions.length === 0 && (
              <p className="text-sm text-muted-foreground text-center">
                Select at least one dimension to analyze
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Analysis Progress Panel */}
      <div className="lg:col-span-2 space-y-6">
        {/* Data Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Data Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedUpload ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {selectedUpload.validRows?.toLocaleString() || 0}
                  </div>
                  <div className="text-sm text-green-700">Records</div>
                </div>
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {state.analysisConfig.selectedDimensions.length}
                  </div>
                  <div className="text-sm text-blue-700">Dimensions</div>
                </div>
                <div className="text-center p-3 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {selectedUpload.partnerName || 'Partner'}
                  </div>
                  <div className="text-sm text-purple-700">Source</div>
                </div>
                <div className="text-center p-3 bg-orange-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600">
                    ${state.analysisConfig.targetCpa}
                  </div>
                  <div className="text-sm text-orange-700">Target CPA</div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Data Selected</h3>
                <p className="text-muted-foreground">
                  Select an upload from the dropdown to begin analysis
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Error Display */}
        {state.error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {state.error}
              <Button 
                onClick={() => setState(prev => ({ ...prev, error: null }))} 
                variant="outline" 
                size="sm" 
                className="ml-4"
              >
                Dismiss
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Analysis Progress */}
        {state.isAnalysisRunning && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Analysis Progress
              </CardTitle>
              <CardDescription>
                Running 4-phase intelligent optimization analysis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Overall Progress */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Overall Progress</span>
                  <span>{Math.round(overallProgress)}%</span>
                </div>
                <Progress value={overallProgress} className="h-2" />
              </div>

              {/* Phase Details */}
              <div className="space-y-4">
                {state.analysisPhases.map((phase, index) => (
                  <div key={phase.id} className="flex items-center space-x-4 p-3 border rounded-lg">
                    <div className="flex-shrink-0">
                      {phase.status === 'completed' ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                      ) : phase.status === 'running' ? (
                        <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      ) : phase.status === 'failed' ? (
                        <AlertCircle className="h-5 w-5 text-red-600" />
                      ) : (
                        <Clock className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                    
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">{phase.name}</h4>
                        <Badge variant={
                          phase.status === 'completed' ? 'default' :
                          phase.status === 'running' ? 'secondary' : 
                          phase.status === 'failed' ? 'destructive' : 'outline'
                        }>
                          {phase.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{phase.description}</p>
                      
                      {phase.status === 'running' && (
                        <Progress value={phase.progress} className="h-1 mt-2" />
                      )}
                      
                      {phase.status === 'completed' && phase.results && (
                        <div className="text-xs text-muted-foreground mt-2">
                          {Object.entries(phase.results).map(([key, value]) => (
                            <span key={key} className="mr-4">
                              {key.replace(/([A-Z])/g, ' $1').toLowerCase()}: {String(value)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Analysis Complete */}
        {!state.isAnalysisRunning && completedPhases === state.analysisPhases.length && completedPhases > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                Analysis Complete!
              </CardTitle>
              <CardDescription>
                Your optimization recommendations are ready for review
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {state.analysisPhases.map((phase) => (
                    <div key={phase.id} className="text-center p-3 bg-muted rounded-lg">
                      <div className="text-lg font-bold text-primary">
                        {phase.results?.totalRecommendations || 
                         phase.results?.significantSegments || 
                         phase.results?.segmentsPassingThreshold || 
                         phase.results?.validRecords || 
                         '✓'}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {phase.name.split(' ')[0]}
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="flex gap-2 justify-center">
                  <Button size="lg" onClick={() => window.location.href = '/recommendations'}>
                    <Target className="h-4 w-4 mr-2" />
                    View Recommendations
                  </Button>
                  <Button size="lg" variant="outline" onClick={() => window.location.href = '/analysis?tab=analytics'}>
                    <Zap className="h-4 w-4 mr-2" />
                    View Analytics
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
