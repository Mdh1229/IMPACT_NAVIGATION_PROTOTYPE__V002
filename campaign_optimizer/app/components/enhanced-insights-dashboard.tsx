
'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Brain,
  Target,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  DollarSign,
  BarChart3,
  FileText,
  Zap,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  MapPin,
  Settings,
  Download,
  RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

interface KeyFinding {
  title: string;
  description: string;
  impact: 'critical' | 'high' | 'medium' | 'low';
  confidence: number;
  evidence: string[];
  businessImplication: string;
}

interface ActionableRecommendation {
  recommendation: string;
  priority: 'immediate' | 'short_term' | 'medium_term' | 'long_term';
  estimatedImpact: string;
  implementationDifficulty: 'low' | 'medium' | 'high';
  specificActions: string[];
  successMetrics: string[];
  riskFactors: string[];
}

interface QuantifiedOpportunity {
  opportunity: string;
  currentPerformance: string;
  projectedPerformance: string;
  potentialRevenue: string;
  confidenceInterval: string;
  timeToRealize: string;
}

interface LLMInsights {
  executiveSummary: string;
  keyFindings: KeyFinding[];
  actionableRecommendations: ActionableRecommendation[];
  quantifiedOpportunities: QuantifiedOpportunity[];
  technicalMethodology: {
    statisticalMethods: string[];
    analysisFramework: string;
    dataQuality: string;
    limitations: string[];
    recommendations: string[];
  };
}

interface InsightsResponse {
  success: boolean;
  insightsId: string;
  insights: LLMInsights;
  metadata: {
    recordsAnalyzed: number;
    analysisType: string;
    generatedAt: string;
  };
}

export default function EnhancedInsightsDashboard() {
  const [selectedUploadId, setSelectedUploadId] = useState<string>('');
  const [availableUploads, setAvailableUploads] = useState<any[]>([]);
  const [insights, setInsights] = useState<LLMInsights | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [analysisType, setAnalysisType] = useState<string>('comprehensive');
  const [metadata, setMetadata] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchAvailableUploads();
  }, []);

  const fetchAvailableUploads = async () => {
    try {
      const response = await fetch('/api/data/uploads');
      if (response.ok) {
        const data = await response.json();
        setAvailableUploads(data.uploads || []);
        if (data.uploads?.length > 0) {
          setSelectedUploadId(data.uploads[0].id);
        }
      }
    } catch (error) {
      console.error('Failed to fetch uploads:', error);
    }
  };

  const generateEnhancedInsights = async () => {
    if (!selectedUploadId) {
      toast({
        title: "No Data Selected",
        description: "Please select a dataset to analyze.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);

    try {
      const response = await fetch('/api/insights/enhanced', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uploadId: selectedUploadId,
          analysisConfig: {
            focusKpis: ['cpa', 'conversion_rate', 'revenue', 'roas'],
            analysisType,
            dimensions: ['state', 'source', 'campaign', 'hour', 'weekday']
          }
        }),
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }

      const result: InsightsResponse = await response.json();
      setInsights(result.insights);
      setMetadata(result.metadata);

      toast({
        title: "Insights Generated Successfully",
        description: `Professional analysis completed for ${result.metadata.recordsAnalyzed.toLocaleString()} records.`,
      });

    } catch (error) {
      console.error('Insights generation error:', error);
      toast({
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "Failed to generate insights.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'critical': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'low': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'immediate': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'short_term': return <Clock className="h-4 w-4 text-orange-500" />;
      case 'medium_term': return <Activity className="h-4 w-4 text-yellow-500" />;
      case 'long_term': return <TrendingUp className="h-4 w-4 text-green-500" />;
      default: return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'low': return 'text-green-600';
      case 'medium': return 'text-yellow-600';
      case 'high': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Advanced Campaign Insights</h1>
          <p className="text-muted-foreground mt-2">
            AI-powered analysis with executive-level insights and actionable recommendations
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={analysisType} onValueChange={setAnalysisType}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Analysis Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="comprehensive">Comprehensive Analysis</SelectItem>
              <SelectItem value="focused">Focused Optimization</SelectItem>
              <SelectItem value="executive_summary">Executive Summary</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={generateEnhancedInsights} disabled={isGenerating || !selectedUploadId}>
            {isGenerating ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Brain className="mr-2 h-4 w-4" />
                Generate Insights
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Dataset Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Dataset Selection
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Select value={selectedUploadId} onValueChange={setSelectedUploadId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select dataset for analysis" />
                </SelectTrigger>
                <SelectContent>
                  {availableUploads.map((upload) => (
                    <SelectItem key={upload.id} value={upload.id}>
                      {upload.filename} ({upload.rowCount?.toLocaleString()} records)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {metadata && (
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>{metadata.recordsAnalyzed?.toLocaleString()} records analyzed</span>
                <span>•</span>
                <span>{new Date(metadata.generatedAt).toLocaleDateString()}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {isGenerating && (
        <Card>
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Generating Advanced Insights</h3>
            <p className="text-muted-foreground">
              Our AI is performing comprehensive statistical analysis and generating actionable recommendations...
            </p>
          </CardContent>
        </Card>
      )}

      {/* Insights Results */}
      <AnimatePresence>
        {insights && !isGenerating && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Executive Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Executive Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-base leading-relaxed">{insights.executiveSummary}</p>
              </CardContent>
            </Card>

            <Tabs defaultValue="findings" className="space-y-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="findings">Key Findings</TabsTrigger>
                <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
                <TabsTrigger value="opportunities">Opportunities</TabsTrigger>
                <TabsTrigger value="methodology">Methodology</TabsTrigger>
              </TabsList>

              {/* Key Findings */}
              <TabsContent value="findings" className="space-y-4">
                {insights.keyFindings.map((finding, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <CardTitle className="text-lg">{finding.title}</CardTitle>
                          <div className="flex items-center gap-2">
                            <Badge className={getImpactColor(finding.impact)}>
                              {finding.impact.toUpperCase()} IMPACT
                            </Badge>
                            <Badge variant="outline">
                              {(finding.confidence * 100).toFixed(0)}% confidence
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <p className="text-muted-foreground">{finding.description}</p>
                        
                        <div>
                          <h5 className="font-medium mb-2">Business Implication</h5>
                          <p className="text-sm bg-blue-50 p-3 rounded-lg">{finding.businessImplication}</p>
                        </div>

                        <div>
                          <h5 className="font-medium mb-2">Supporting Evidence</h5>
                          <ul className="text-sm space-y-1">
                            {finding.evidence.map((evidence, idx) => (
                              <li key={idx} className="flex items-center gap-2">
                                <CheckCircle className="h-3 w-3 text-green-600" />
                                {evidence}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </TabsContent>

              {/* Actionable Recommendations */}
              <TabsContent value="recommendations" className="space-y-4">
                {insights.actionableRecommendations.map((rec, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <CardTitle className="text-lg">{rec.recommendation}</CardTitle>
                          <div className="flex items-center gap-2">
                            {getPriorityIcon(rec.priority)}
                            <Badge variant="secondary">
                              {rec.priority.replace('_', ' ').toUpperCase()}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <h5 className="font-medium mb-2">Estimated Impact</h5>
                            <p className="text-sm bg-green-50 p-3 rounded-lg font-medium text-green-800">
                              {rec.estimatedImpact}
                            </p>
                          </div>
                          <div>
                            <h5 className="font-medium mb-2">Implementation</h5>
                            <p className={`text-sm p-3 rounded-lg font-medium ${getDifficultyColor(rec.implementationDifficulty)}`}>
                              {rec.implementationDifficulty.toUpperCase()} difficulty
                            </p>
                          </div>
                        </div>

                        <div>
                          <h5 className="font-medium mb-2">Specific Actions</h5>
                          <ul className="text-sm space-y-1">
                            {rec.specificActions.map((action, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2" />
                                {action}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <h5 className="font-medium mb-2">Success Metrics</h5>
                            <ul className="text-sm space-y-1">
                              {rec.successMetrics.map((metric, idx) => (
                                <li key={idx} className="flex items-center gap-2">
                                  <BarChart3 className="h-3 w-3 text-green-600" />
                                  {metric}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h5 className="font-medium mb-2">Risk Factors</h5>
                            <ul className="text-sm space-y-1">
                              {rec.riskFactors.map((risk, idx) => (
                                <li key={idx} className="flex items-center gap-2">
                                  <AlertTriangle className="h-3 w-3 text-yellow-600" />
                                  {risk}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </TabsContent>

              {/* Quantified Opportunities */}
              <TabsContent value="opportunities" className="space-y-4">
                {insights.quantifiedOpportunities.map((opp, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <DollarSign className="h-5 w-5 text-green-600" />
                          {opp.opportunity}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          <div className="p-4 bg-red-50 rounded-lg">
                            <h5 className="font-medium text-red-700 mb-1">Current Performance</h5>
                            <p className="text-sm text-red-600">{opp.currentPerformance}</p>
                          </div>
                          <div className="p-4 bg-green-50 rounded-lg">
                            <h5 className="font-medium text-green-700 mb-1">Projected Performance</h5>
                            <p className="text-sm text-green-600 font-semibold">{opp.projectedPerformance}</p>
                          </div>
                          <div className="p-4 bg-blue-50 rounded-lg">
                            <h5 className="font-medium text-blue-700 mb-1">Potential Revenue</h5>
                            <p className="text-sm text-blue-600 font-semibold">{opp.potentialRevenue}</p>
                          </div>
                          <div className="p-4 bg-purple-50 rounded-lg">
                            <h5 className="font-medium text-purple-700 mb-1">Confidence Interval</h5>
                            <p className="text-sm text-purple-600">{opp.confidenceInterval}</p>
                          </div>
                          <div className="p-4 bg-orange-50 rounded-lg">
                            <h5 className="font-medium text-orange-700 mb-1">Time to Realize</h5>
                            <p className="text-sm text-orange-600">{opp.timeToRealize}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </TabsContent>

              {/* Technical Methodology */}
              <TabsContent value="methodology" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Settings className="h-5 w-5" />
                      Technical Methodology
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h5 className="font-medium mb-2">Analysis Framework</h5>
                      <p className="text-sm bg-blue-50 p-3 rounded-lg">{insights.technicalMethodology.analysisFramework}</p>
                    </div>

                    <div>
                      <h5 className="font-medium mb-2">Statistical Methods</h5>
                      <div className="flex flex-wrap gap-2">
                        {insights.technicalMethodology.statisticalMethods.map((method, idx) => (
                          <Badge key={idx} variant="outline">{method}</Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h5 className="font-medium mb-2">Data Quality Assessment</h5>
                      <p className="text-sm text-muted-foreground">{insights.technicalMethodology.dataQuality}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h5 className="font-medium mb-2">Limitations</h5>
                        <ul className="text-sm space-y-1">
                          {insights.technicalMethodology.limitations.map((limitation, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <AlertTriangle className="h-3 w-3 text-yellow-600 mt-0.5" />
                              {limitation}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h5 className="font-medium mb-2">Enhancement Recommendations</h5>
                        <ul className="text-sm space-y-1">
                          {insights.technicalMethodology.recommendations.map((rec, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <Zap className="h-3 w-3 text-blue-600 mt-0.5" />
                              {rec}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty State */}
      {!insights && !isGenerating && (
        <Card>
          <CardContent className="p-8 text-center">
            <Brain className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Ready to Generate Insights</h3>
            <p className="text-muted-foreground mb-4">
              Select a dataset and click "Generate Insights" to create professional, AI-powered campaign analysis.
            </p>
            <Button onClick={generateEnhancedInsights} disabled={!selectedUploadId}>
              <Brain className="mr-2 h-4 w-4" />
              Generate Advanced Insights
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
