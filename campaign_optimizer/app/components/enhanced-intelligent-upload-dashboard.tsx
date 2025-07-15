
'use client';

// Enhanced Intelligent Upload Dashboard with Pre-Configuration
// Supports 47-column structure and automated analysis

import React, { useState, useCallback, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { 
  Upload, 
  FileSpreadsheet, 
  CheckCircle, 
  AlertCircle, 
  Brain, 
  TrendingUp, 
  Zap,
  Eye,
  Settings,
  BarChart3,
  Database,
  Sparkles,
  Target,
  Users,
  Calendar,
  MapPin,
  Hash,
  DollarSign,
  Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  COMPREHENSIVE_SCHEMA,
  FIELD_GROUPS,
  VERTICAL_OPTIONS,
  TRANSACTION_TYPE_OPTIONS,
  MappingSuggestion,
  EnhancedColumnMapping,
  DataStructure,
  DataProfile,
  QualityIssue
} from '@/lib/types';

interface UploadStep {
  id: number;
  title: string;
  description: string;
  icon: React.ReactNode;
  status: 'pending' | 'active' | 'completed' | 'error';
}

interface Upload {
  id: string;
  filename: string;
  originalName: string;
  status: string;
  totalRows?: number;
  validRows?: number;
  qualityScore?: number;
  autoDetected?: {
    partnerName?: string;
    vertical?: string;
    transactionType?: string;
  };
  detectedStructure?: DataStructure;
  suggestedMapping?: EnhancedColumnMapping;
  qualityReport?: {
    id: string;
    overallScore: number;
    totalRows: number;
    validRows: number;
    issues: QualityIssue[];
  };
}

interface ProcessingSummary {
  totalRows: number;
  totalRevenue: number;
  totalConversions: number;
  totalVolume: number;
  averageCpa: number;
  conversionRate: number;
}

export default function EnhancedIntelligentUploadDashboard() {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [upload, setUpload] = useState<Upload | null>(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Configuration state
  const [partnerName, setPartnerName] = useState('');
  const [targetCpa, setTargetCpa] = useState('');
  const [vertical, setVertical] = useState('');
  const [transactionType, setTransactionType] = useState('');
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [useMultipleCpas, setUseMultipleCpas] = useState(false);
  const [cpaTargetsByCoverage, setCpaTargetsByCoverage] = useState<Record<string, string>>({});
  
  // Analysis state
  const [processingComplete, setProcessingComplete] = useState(false);
  const [processingSummary, setProcessingSummary] = useState<ProcessingSummary | null>(null);

  const steps: UploadStep[] = [
    {
      id: 1,
      title: 'Data Upload',
      description: 'Upload your campaign data CSV file',
      icon: <Upload className="w-5 h-5" />,
      status: currentStep === 1 ? 'active' : currentStep > 1 ? 'completed' : 'pending'
    },
    {
      id: 2,
      title: 'Smart Configuration',
      description: 'AI-powered field mapping and setup',
      icon: <Brain className="w-5 h-5" />,
      status: currentStep === 2 ? 'active' : currentStep > 2 ? 'completed' : 'pending'
    },
    {
      id: 3,
      title: 'Validation & Preview',
      description: 'Review data quality and configuration',
      icon: <Eye className="w-5 h-5" />,
      status: currentStep === 3 ? 'active' : currentStep > 3 ? 'completed' : 'pending'
    },
    {
      id: 4,
      title: 'Processing Complete',
      description: 'Ready for advanced analysis',
      icon: <Sparkles className="w-5 h-5" />,
      status: currentStep === 4 ? 'active' : 'pending'
    }
  ];

  // File upload handler
  const handleFileUpload = useCallback(async (file: File) => {
    if (!file) return;

    setSelectedFile(file);
    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('partnerId', 'temp-partner'); // Would get from auth context

      const response = await fetch('/api/upload/csv', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        setUpload(result.upload);
        
        // Auto-populate fields based on AI detection
        if (result.upload.autoDetected) {
          if (result.upload.autoDetected.partnerName) {
            setPartnerName(result.upload.autoDetected.partnerName);
          }
          if (result.upload.autoDetected.vertical) {
            setVertical(result.upload.autoDetected.vertical);
          }
          if (result.upload.autoDetected.transactionType) {
            setTransactionType(result.upload.autoDetected.transactionType);
          }
        }

        // Set up initial column mapping from AI suggestions
        if (result.upload.suggestedMapping) {
          const initialMapping: Record<string, string> = {};
          Object.entries(result.upload.suggestedMapping).forEach(([csvColumn, mapping]: [string, any]) => {
            if (mapping.suggestion.confidence > 70) {
              initialMapping[csvColumn] = mapping.suggestion.field;
            }
          });
          setColumnMapping(initialMapping);
        }

        setCurrentStep(2);
        setSuccess('File uploaded successfully! AI analysis complete.');
      } else {
        setError(result.error || 'Upload failed');
      }
    } catch (error) {
      setError('Upload failed: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setUploading(false);
    }
  }, []);

  // Process data with configuration
  const handleProcessData = useCallback(async () => {
    if (!upload || !targetCpa) {
      setError('Please complete all required fields');
      return;
    }

    setProcessing(true);
    setError(null);
    setProcessingProgress(0);

    // Simulate progress updates
    const progressInterval = setInterval(() => {
      setProcessingProgress(prev => Math.min(prev + 10, 90));
    }, 200);

    try {
      const response = await fetch('/api/data/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          uploadId: upload.id,
          columnMapping,
          partnerName,
          targetCpa: parseFloat(targetCpa),
          vertical,
          transactionType,
          cpaTargetsByCoverage: useMultipleCpas ? 
            Object.fromEntries(
              Object.entries(cpaTargetsByCoverage).map(([k, v]) => [k, parseFloat(v)])
            ) : undefined
        }),
      });

      const result = await response.json();

      clearInterval(progressInterval);
      setProcessingProgress(100);

      if (result.success) {
        setProcessingSummary(result.summary);
        setProcessingComplete(true);
        setCurrentStep(4);
        setSuccess('Data processing completed successfully!');
      } else {
        setError(result.errors?.join(', ') || 'Processing failed');
      }
    } catch (error) {
      clearInterval(progressInterval);
      setError('Processing failed: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setProcessing(false);
    }
  }, [upload, columnMapping, partnerName, targetCpa, vertical, transactionType, useMultipleCpas, cpaTargetsByCoverage]);

  // Get field icon
  const getFieldIcon = (fieldName: string) => {
    const iconMap: Record<string, React.ReactNode> = {
      'dateEt': <Calendar className="w-4 h-4" />,
      'revenue': <DollarSign className="w-4 h-4" />,
      'state': <MapPin className="w-4 h-4" />,
      'advertisingSource': <Target className="w-4 h-4" />,
      'keyword': <Hash className="w-4 h-4" />,
      'age': <Users className="w-4 h-4" />,
      'volume': <BarChart3 className="w-4 h-4" />,
      'disposSale': <TrendingUp className="w-4 h-4" />
    };
    return iconMap[fieldName] || <Activity className="w-4 h-4" />;
  };

  // Get confidence badge color
  const getConfidenceBadgeColor = (confidence: number) => {
    if (confidence >= 90) return 'bg-green-500';
    if (confidence >= 70) return 'bg-blue-500';
    if (confidence >= 50) return 'bg-yellow-500';
    return 'bg-gray-500';
  };

  // Render step content
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <Card className="border-2 border-dashed border-gray-300 hover:border-blue-400 transition-colors">
              <CardContent className="pt-6">
                <div className="text-center">
                  <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Upload Campaign Data
                  </h3>
                  <p className="text-sm text-gray-500 mb-4">
                    Upload your CSV file containing campaign performance data. Our AI will automatically analyze and configure the optimal setup.
                  </p>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                    className="hidden"
                    id="file-upload"
                    disabled={uploading}
                  />
                  <label
                    htmlFor="file-upload"
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer disabled:opacity-50"
                  >
                    {uploading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <FileSpreadsheet className="w-4 h-4 mr-2" />
                        Choose CSV File
                      </>
                    )}
                  </label>
                </div>
              </CardContent>
            </Card>

            {selectedFile && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-gray-50 p-4 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="font-medium">{selectedFile.name}</p>
                    <p className="text-sm text-gray-500">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        );

      case 2:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Brain className="w-5 h-5 text-blue-600" />
                  <span>AI-Powered Configuration</span>
                </CardTitle>
                <CardDescription>
                  Our AI has analyzed your data and pre-configured the optimal settings. Review and adjust as needed.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Data Quality Overview */}
                {upload?.qualityReport && (
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h4 className="font-medium mb-2 flex items-center">
                      <Database className="w-4 h-4 mr-2" />
                      Data Quality Analysis
                    </h4>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-gray-600">Quality Score</p>
                        <p className="font-semibold text-lg">
                          {upload.qualityReport.overallScore}%
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Total Rows</p>
                        <p className="font-semibold text-lg">
                          {upload.qualityReport.totalRows.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-600">Valid Rows</p>
                        <p className="font-semibold text-lg">
                          {upload.qualityReport.validRows.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Auto-detected Configuration */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="partnerName">Partner Name *</Label>
                    <Input
                      id="partnerName"
                      value={partnerName}
                      onChange={(e) => setPartnerName(e.target.value)}
                      placeholder="Enter partner name"
                      className="mt-1"
                    />
                    {upload?.autoDetected?.partnerName && (
                      <p className="text-xs text-green-600 mt-1">
                        ✓ Auto-detected: {upload.autoDetected.partnerName}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="targetCpa">Target CPA ($) *</Label>
                    <Input
                      id="targetCpa"
                      type="number"
                      step="0.01"
                      value={targetCpa}
                      onChange={(e) => setTargetCpa(e.target.value)}
                      placeholder="50.00"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="vertical">Vertical</Label>
                    <Select value={vertical} onValueChange={setVertical}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select vertical" />
                      </SelectTrigger>
                      <SelectContent>
                        {VERTICAL_OPTIONS.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {upload?.autoDetected?.vertical && (
                      <p className="text-xs text-green-600 mt-1">
                        ✓ Auto-detected: {upload.autoDetected.vertical}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="transactionType">Transaction Type</Label>
                    <Select value={transactionType} onValueChange={setTransactionType}>
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {TRANSACTION_TYPE_OPTIONS.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {upload?.autoDetected?.transactionType && (
                      <p className="text-xs text-green-600 mt-1">
                        ✓ Auto-detected: {upload.autoDetected.transactionType}
                      </p>
                    )}
                  </div>
                </div>

                {/* Column Mapping */}
                {upload?.suggestedMapping && (
                  <Tabs defaultValue="suggested" className="w-full">
                    <TabsList>
                      <TabsTrigger value="suggested">AI Suggestions</TabsTrigger>
                      <TabsTrigger value="manual">Manual Mapping</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="suggested" className="space-y-4">
                      <h4 className="font-medium">Intelligent Field Mapping</h4>
                      <div className="space-y-3 max-h-64 overflow-y-auto">
                        {Object.entries(upload.suggestedMapping).map(([csvColumn, mapping]: [string, any]) => (
                          <div key={csvColumn} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center space-x-3">
                              {getFieldIcon(mapping.suggestion.field)}
                              <div>
                                <p className="font-medium text-sm">{csvColumn}</p>
                                <p className="text-xs text-gray-500">
                                  {mapping.suggestion.reasoning}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Badge 
                                className={`${getConfidenceBadgeColor(mapping.suggestion.confidence)} text-white text-xs`}
                              >
                                {mapping.suggestion.confidence}%
                              </Badge>
                              <Select
                                value={columnMapping[csvColumn] || mapping.suggestion.field}
                                onValueChange={(value) => setColumnMapping(prev => ({
                                  ...prev,
                                  [csvColumn]: value
                                }))}
                              >
                                <SelectTrigger className="w-40">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="skip">Skip</SelectItem>
                                  {Object.entries(COMPREHENSIVE_SCHEMA).map(([key, value]) => (
                                    <SelectItem key={key} value={key}>
                                      {key}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="manual">
                      <p className="text-sm text-gray-600 mb-4">
                        Manually configure field mappings if the AI suggestions need adjustment.
                      </p>
                      {/* Manual mapping interface would go here */}
                    </TabsContent>
                  </Tabs>
                )}

                {/* Advanced Options */}
                <div className="border-t pt-4">
                  <div className="flex items-center space-x-2 mb-4">
                    <Switch
                      checked={useMultipleCpas}
                      onCheckedChange={setUseMultipleCpas}
                    />
                    <Label>Multiple CPA Targets by Coverage Type</Label>
                  </div>
                  
                  {useMultipleCpas && (
                    <div className="space-y-2 ml-6">
                      <p className="text-sm text-gray-600">
                        Set different CPA targets for different coverage types:
                      </p>
                      {/* CPA by coverage interface would go here */}
                    </div>
                  )}
                </div>

                <div className="flex justify-between">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentStep(1)}
                  >
                    Back
                  </Button>
                  <Button
                    onClick={() => setCurrentStep(3)}
                    disabled={!partnerName || !targetCpa}
                  >
                    Review Configuration
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );

      case 3:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Eye className="w-5 h-5 text-green-600" />
                  <span>Configuration Review</span>
                </CardTitle>
                <CardDescription>
                  Review your configuration before processing the data for analysis.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Configuration Summary */}
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h4 className="font-medium">Basic Configuration</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Partner:</span>
                        <span className="font-medium">{partnerName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Target CPA:</span>
                        <span className="font-medium">${targetCpa}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Vertical:</span>
                        <span className="font-medium">{vertical || 'Not specified'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Transaction Type:</span>
                        <span className="font-medium">{transactionType || 'Not specified'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-medium">Data Summary</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Rows:</span>
                        <span className="font-medium">{upload?.totalRows?.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Valid Rows:</span>
                        <span className="font-medium">{upload?.validRows?.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Quality Score:</span>
                        <span className="font-medium">{upload?.qualityScore}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Mapped Fields:</span>
                        <span className="font-medium">
                          {Object.values(columnMapping).filter(v => v !== 'skip').length}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quality Issues */}
                {upload?.qualityReport?.issues && upload.qualityReport.issues.length > 0 && (
                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <h4 className="font-medium mb-2 flex items-center text-yellow-800">
                      <AlertCircle className="w-4 h-4 mr-2" />
                      Data Quality Issues
                    </h4>
                    <div className="space-y-2">
                      {upload.qualityReport.issues.slice(0, 3).map((issue, index) => (
                        <div key={index} className="text-sm">
                          <p className="font-medium text-yellow-800">{issue.type}</p>
                          <p className="text-yellow-700">{issue.description}</p>
                          <p className="text-yellow-600">{issue.recommendation}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {processing && (
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                      <span className="font-medium">Processing Campaign Data...</span>
                    </div>
                    <Progress value={processingProgress} className="w-full" />
                    <p className="text-sm text-gray-600 mt-2">
                      Transforming and validating {upload?.totalRows?.toLocaleString()} records...
                    </p>
                  </div>
                )}

                <div className="flex justify-between">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentStep(2)}
                    disabled={processing}
                  >
                    Back to Configuration
                  </Button>
                  <Button
                    onClick={handleProcessData}
                    disabled={processing || !partnerName || !targetCpa}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {processing ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Processing...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 mr-2" />
                        Process Data
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );

      case 4:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <Card className="border-green-200 bg-green-50">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-green-800">
                  <CheckCircle className="w-5 h-5" />
                  <span>Processing Complete!</span>
                </CardTitle>
                <CardDescription className="text-green-700">
                  Your campaign data has been successfully processed and is ready for advanced analysis.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {processingComplete && processingSummary && (
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <h4 className="font-medium text-green-800">Processing Summary</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Records Processed:</span>
                          <span className="font-medium">{processingSummary.totalRows.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Total Revenue:</span>
                          <span className="font-medium">${processingSummary.totalRevenue.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Total Conversions:</span>
                          <span className="font-medium">{processingSummary.totalConversions.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Average CPA:</span>
                          <span className="font-medium">${processingSummary.averageCpa.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Conversion Rate:</span>
                          <span className="font-medium">{processingSummary.conversionRate.toFixed(2)}%</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <h4 className="font-medium text-green-800">Next Steps</h4>
                      <div className="space-y-3">
                        <Button className="w-full" asChild>
                          <a href="/analysis">
                            <TrendingUp className="w-4 h-4 mr-2" />
                            Start Advanced Analysis
                          </a>
                        </Button>
                        <Button variant="outline" className="w-full" asChild>
                          <a href="/data-management">
                            <Database className="w-4 h-4 mr-2" />
                            View Data Management
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-4xl mx-auto p-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Intelligent Campaign Data Upload
          </h1>
          <p className="text-lg text-gray-600">
            AI-powered data analysis and configuration for optimal campaign optimization
          </p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center">
                  <div
                    className={`
                      w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-300
                      ${step.status === 'completed' 
                        ? 'bg-green-600 border-green-600 text-white' 
                        : step.status === 'active'
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : step.status === 'error'
                        ? 'bg-red-600 border-red-600 text-white'
                        : 'bg-white border-gray-300 text-gray-400'
                      }
                    `}
                  >
                    {step.status === 'completed' ? (
                      <CheckCircle className="w-6 h-6" />
                    ) : (
                      step.icon
                    )}
                  </div>
                  <div className="text-center mt-2">
                    <p className={`text-sm font-medium ${
                      step.status === 'active' ? 'text-blue-600' : 
                      step.status === 'completed' ? 'text-green-600' : 'text-gray-500'
                    }`}>
                      {step.title}
                    </p>
                    <p className="text-xs text-gray-400 max-w-24">
                      {step.description}
                    </p>
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <div 
                    className={`flex-1 h-0.5 mx-4 transition-all duration-300 ${
                      steps[index + 1].status === 'completed' || steps[index + 1].status === 'active'
                        ? 'bg-blue-600' 
                        : 'bg-gray-300'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Alerts */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6"
            >
              <Alert className="border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">
                  {error}
                </AlertDescription>
              </Alert>
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-6"
            >
              <Alert className="border-green-200 bg-green-50">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  {success}
                </AlertDescription>
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Step Content */}
        <div className="mb-8">
          {renderStepContent()}
        </div>

        {/* Footer */}
        <div className="text-center text-sm text-gray-500">
          <p>
            Powered by AI-driven analysis • Supports 47-column data structure • 
            Advanced statistical analysis ready
          </p>
        </div>
      </div>
    </div>
  );
}

